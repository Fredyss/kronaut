import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OPERATOR_SOURCE } from '../../../access/audit/write.ts';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  call,
  db,
  errorOf,
  inMinutes,
  ownerAuth,
  scheduleCall,
  scheduled,
  stopPosts,
  store,
  TZ,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { close, undo } from '../../../flow/workspace-deletion/deletion.ts';
import { deletionLogIn } from '../../../infrastructure/deletion-log/log.ts';
import { checkOriginals } from '../../../records/original-availability/stored-files.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { act, destinationRow, internalDestination, moveTo } from '../../destinations/testing.ts';
import { lookAtFiles } from '../check/look.ts';
import { createStaging } from '../staging.ts';
import { finishPutBack } from '../video/process-finish.ts';
import { now, pass, request, run, runAfterADay, startAnew, tally, turnOn } from './testing/runs.ts';
import {
  channels,
  draftWith,
  item,
  query,
  sent,
  startClearing,
  type Video,
  video,
} from './testing.ts';

const logger = pino({ level: 'silent' });
let test: TestDatabase;
let dir: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
  dir = await mkdtemp(join(tmpdir(), 'kronaut-clearing-'));
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
  await rm(dir, { recursive: true, force: true });
});

beforeEach(async () => {
  await setPolicy({ mode: 'none' });
  await startAnew();
});

const time = () => ({ scheduleLocal: inMinutes(120), scheduleTz: TZ });
const at = () => ({ mode: 'instant', ...time() });

const check = (clip: Video) =>
  checkOriginals({ db, store, logger }, { workspaceId, mediaIds: [clip.id] });

const mark = (clip: Video) =>
  query(sql`update media_assets set damaged_at = now() where id = ${clip.id}`);

// The same file comes in once more, as a converted upload or an import by link ends.
async function uploadAgain({ key }: Video) {
  const [upload] = await query(sql<{ id: string }>`
    insert into media_assets (workspace_id, kind, state, storage_key)
    values (${workspaceId}, 'video', 'processing', encode(sha256(gen_random_uuid()::text::bytea), 'hex'))
    returning id`);
  return await finishPutBack({ db, store }, { workspaceId, id: upload?.id ?? '' }, key);
}

function look() {
  const staging = createStaging(join(dir, 'staging'));
  const deps = { db, store, staging, logger, now: () => Temporal.Now.instant() };
  return lookAtFiles(deps, 'start', new AbortController().signal);
}

interface Waiting {
  readonly clip: Video;
  readonly post: PostDto;
}

type Act = () => Promise<unknown>;

async function failed({ clip }: Waiting) {
  const post = await scheduled(await draftWith([clip]));
  const destinationId = await internalDestination(post);
  await moveTo(destinationId, 'failed');
  const publicId = post.destinations[0]?.id ?? '';
  const { version } = await destinationRow(destinationId);
  return { post, destinationId, publicId, version };
}

const ok = async (response: Promise<Response>) => expect((await response).ok).toBe(true);

// What each one needs first, and then the event.
const EVENTS: readonly (readonly [string, (waiting: Waiting) => Promise<Act>])[] = [
  [
    'a draft with it is saved',
    async ({ clip }) =>
      () =>
        draftWith([clip]),
  ],
  [
    'a draft gets it',
    async ({ clip }) => {
      const { id, version } = await draftWith([]);
      return () =>
        request('PATCH', `posts/${id}`, { expectedVersion: version, items: [item(clip)] });
    },
  ],
  [
    'a post whose channels were canceled is a draft again, with a new title only',
    async ({ clip }) => {
      const { id, version } = await scheduled(await draftWith([clip]));
      const canceled = await request('POST', `posts/${id}/cancel`, { expectedVersion: version });
      const { version: expectedVersion } = (await canceled.json()) as PostDto;
      return () => request('PATCH', `posts/${id}`, { expectedVersion, title: 'Nový názov' });
    },
  ],
  [
    'a post with it is copied',
    async ({ post }) =>
      () =>
        request('POST', `posts/${post.id}/duplicate`),
  ],
  [
    'a CSV file with it is imported',
    async ({ clip }) => {
      const destinations = [{ accountId: channels[0], publishType: 'post' }];
      const rows = [{ items: [item(clip)], destinations, schedule: at() }];
      return () => request('POST', 'post-imports', { rows });
    },
  ],
  [
    'a post with it is scheduled',
    async ({ clip }) => {
      const post = await draftWith([clip]);
      return () => scheduled(post);
    },
  ],
  [
    'someone asks for the approval of a post with it',
    async ({ clip }) => {
      await setPolicy({ mode: 'required' });
      const { id, version } = await draftWith([clip]);
      const body = { expectedVersion: version, schedule: time() };
      return () => request('POST', `posts/${id}/approval-requests`, body);
    },
  ],
  [
    'a failed post with it is sent again',
    async (waiting) => {
      const target = await failed(waiting);
      return () => ok(act(target, 'send-again', { mode: 'asap' }));
    },
  ],
  [
    'a post with it becomes evergreen',
    async ({ post }) =>
      () =>
        request('PUT', `posts/${post.id}/evergreen`),
  ],
  [
    'a series with it starts',
    async ({ clip }) => {
      const post = await draftWith([clip]);
      return () => ok(scheduleCall(post, { ...at(), repeat: { freq: 'daily' } }));
    },
  ],
  [
    'it is kept',
    async ({ clip }) =>
      () =>
        request('POST', `media/${clip.mediaId}/keep`),
  ],
  [
    'it is no longer kept',
    async ({ clip }) => {
      await request('POST', `media/${clip.mediaId}/keep`);
      return () => request('DELETE', `media/${clip.mediaId}/keep`);
    },
  ],
  [
    'the same file is uploaded',
    async ({ clip }) =>
      () =>
        uploadAgain(clip),
  ],
  [
    'its file is found to be damaged',
    async ({ clip }) => {
      await store.delete(clip.key);
      return async () => {
        expect(await check(clip)).toBe('away');
        await store.put(clip.key, clip.bytes, clip.sha256);
      };
    },
  ],
  [
    'its file is found to be good again',
    async ({ clip }) => {
      await mark(clip);
      return () => check(clip);
    },
  ],
  [
    'it is deleted from the library',
    async ({ clip, post }) => {
      await request('DELETE', `posts/${post.id}`);
      return () => request('DELETE', `media/${clip.mediaId}`);
    },
  ],
  [
    'clearing is turned on again',
    async () => {
      await turnOn(null);
      return () => turnOn(1);
    },
  ],
  [
    'the workspace is opened again after it was closed',
    async () => {
      const deps = { db, log: deletionLogIn(dir, logger) };
      await close(deps, { workspaceId, name: null }, OPERATOR_SOURCE);
      return () => undo(deps, workspaceId, OPERATOR_SOURCE);
    },
  ],
];

describe('the wait of a video ends when', () => {
  it.each(EVENTS)('%s', async (_when, prepare) => {
    const clip = await video();
    const event = await prepare({ clip, post: await sent(clip) });
    await query(sql`update media_assets set free_since = now() - interval '25 hours'
                     where id = ${clip.id}`);
    expect(await now(clip)).toMatch(/^waits$|^file lost$/);
    await event();
    expect(await now(clip)).toBe('stored');
  });

  it('the task finds that something needs it after all', async () => {
    const clip = await video();
    await sent(clip);
    await draftWith([clip]);
    await query(sql`update media_assets set free_since = now() where id = ${clip.id}`);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('stored');
  });
});

describe('a wait that began again', () => {
  it('takes all the days once more', async () => {
    const clip = await video();
    await sent(clip);
    await run();
    await pass(23);
    await sent(clip);
    expect(await run()).toEqual(tally());
    await pass(23.9);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  it('is only that of the video that was used', async () => {
    const [one, other] = [await video(), await video()];
    await sent(one, other);
    await run();
    await pass(24.1);
    const draft = await draftWith([one]);
    await request('DELETE', `posts/${draft.id}`);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect([await now(one), await now(other)]).toEqual(['waits', 'cleared']);
  });
});

describe('a wait goes on', () => {
  it('when the days change', async () => {
    const clip = await video();
    await sent(clip);
    await run();
    await pass(23);
    await turnOn(2);
    expect(await now(clip)).toBe('waits');
    await pass(24.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  it('when an export is requested, and nothing is deleted until it ended', async () => {
    const clip = await video();
    await sent(clip);
    await run();
    await pass(24.1);
    await request('POST', 'exports');
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await query(sql`delete from workspace_exports`);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });
});

describe('a video whose file was deleted', () => {
  async function cleared(): Promise<Video> {
    const clip = await video();
    await sent(clip);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
    return clip;
  }

  it('is stored again once the same file is uploaded, and waits in full', async () => {
    const clip = await cleared();
    await store.put(clip.key, clip.bytes, clip.sha256);
    expect(await uploadAgain(clip)).toBe('duplicate');
    expect(await now(clip)).toBe('stored');
    expect(await run()).toEqual(tally());
    await pass(23.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('is stored again once the daily look finds its file, and waits in full', async () => {
    const clip = await cleared();
    await store.put(clip.key, clip.bytes, clip.sha256);
    expect(await now(clip)).toBe('cleared, file left');
    await look();
    expect(await now(clip)).toBe('stored');
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
  });

  it('can’t be kept any more, nor go into another draft', async () => {
    const clip = await cleared();
    const kept = await call('POST', `media/${clip.mediaId}/keep`, ownerAuth);
    expect(kept.status).toBe(409);
    expect((await errorOf(kept)).code).toBe('media_cleared');
    const used = await call('POST', 'posts', ownerAuth, { items: [item(clip)] });
    expect(used.status).toBe(422);
    expect((await errorOf(used)).details).toEqual([
      { path: 'body.items.0.media.0.mediaId', code: 'media_cleared' },
    ]);
  });

  it('is still in its post, and in a copy of it', async () => {
    const clip = await video();
    const post = await sent(clip);
    await runAfterADay();
    const copy = await request('POST', `posts/${post.id}/duplicate`);
    const { items } = (await copy.json()) as PostDto;
    expect(items[0]?.media).toMatchObject([{ mediaId: clip.mediaId }]);
    expect(await now(clip)).toBe('cleared');
  });
});
