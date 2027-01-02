import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { OPERATOR_SOURCE } from '../../../access/audit/write.ts';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  call,
  db,
  errorOf,
  owner,
  ownerAuth,
  SYSTEM,
  scheduled,
  stopPosts,
  store,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { close, undo } from '../../../flow/workspace-deletion/deletion.ts';
import { deletionLogIn } from '../../../infrastructure/deletion-log/log.ts';
import { lockStorageKeys } from '../../../records/original-availability/key-lock.ts';
import { checkOriginals } from '../../../records/original-availability/stored-files.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import { uploadAgain as sameFile } from './testing/files.ts';
import { audited, clearingFirst, eventFirst, type Gate, inOrder } from './testing/order.ts';
import { now, pass, request, run, startAnew, tally, turnOn } from './testing/runs.ts';
import { draftWith, item, query, sent, startClearing, type Video, video } from './testing.ts';
import { beginVisit, dueVideos } from './visit.ts';

const logger = pino({ level: 'silent' });
let test: TestDatabase;
let dir: string;
let clip: Video;
let post: PostDto;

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

// A video that the next run would clear.
beforeEach(async () => {
  await startAnew();
  clip = await video();
  post = await sent(clip);
  await run();
  await pass(24.1);
});

const answerOf = async (response: Response) => {
  if (response.ok) return 'ok';
  const { code, details = [] } = await errorOf(response);
  return [code, ...details.map((detail) => detail.code)].join(' ');
};

const uploadAgain = () => sameFile(clip);

const keep = () => call('POST', `media/${clip.mediaId}/keep`, ownerAuth).then(answerOf);
const evergreen = () => call('PUT', `posts/${post.id}/evergreen`, ownerAuth).then(answerOf);
const remove = () => call('DELETE', `media/${clip.mediaId}`, ownerAuth).then(answerOf);
const draft = () => call('POST', 'posts', ownerAuth, { items: [item(clip)] }).then(answerOf);
const damaged = () => checkOriginals({ db, store, logger }, { workspaceId, mediaIds: [clip.id] });

const REJECTED: Gate = ['media_assets', "new.state = 'rejected'"];
const DAMAGED: Gate = ['media_assets', 'new.damaged_at is not null'];
const ENDED: Gate = ['media_assets', 'new.original_removed_at is not null'];

const nothing = async (): Promise<unknown> => undefined;
const withoutPosts = () => request('DELETE', `posts/${post.id}`);

async function otherBytes() {
  await store.delete(clip.key);
  await putBytes(store, clip.key, Buffer.from('other bytes'));
}

const DRAFT = 'resolvingContent (a draft, a copy, an import)';
const FREEZE = 'holdPostOriginals (scheduling, asking, sending again, a series, evergreen)';
const KEEP = 'setKept (keeping it, or no longer)';
const DELETE = 'softDelete (the library)';
const UPLOAD = 'keepDuplicate (an upload or import of the same file)';
const MARK = 'checkFile (the mark of a damaged file)';

describe('whoever takes the video', () => {
  it.each([
    [DRAFT, nothing, ['item_media', 'true'], draft],
    [FREEZE, nothing, audited('evergreen.marked'), evergreen],
    [KEEP, nothing, audited('media.kept'), keep],
    [DELETE, withoutPosts, audited('media.deleted'), remove],
    [UPLOAD, nothing, REJECTED, uploadAgain],
    [MARK, otherBytes, DAMAGED, damaged],
  ] as const)('before the clearing keeps its file: %s', async (_function, prepare, gate, event) => {
    await prepare();
    const [, counts] = await eventFirst(gate, clip, event);
    expect(counts).toEqual(tally({ left: 1 }));
    expect(await now(clip)).toBe('stored');
  });

  it.each([
    [DRAFT, nothing, draft, 'unprocessable media_cleared'],
    [FREEZE, nothing, evergreen, 'preflight_failed media_cleared'],
    [KEEP, nothing, keep, 'media_cleared'],
    [DELETE, withoutPosts, remove, 'ok'],
    [MARK, otherBytes, damaged, 'damaged'],
  ] as const)('after it finds it cleared: %s', async (_function, prepare, event, answer) => {
    await prepare();
    expect(await clearingFirst(event)).toEqual([tally({ cleared: 1 }), answer]);
    expect(await now(clip)).toBe('cleared');
  });

  it(`between its two steps gets the file back: ${UPLOAD}`, async () => {
    expect(await clearingFirst(uploadAgain)).toEqual([tally({ left: 1 }), 'duplicate']);
    expect(await now(clip)).toBe('stored');
  });

  it('after it can still change the title of a post that has it', async () => {
    const { id, version } = await scheduled(await draftWith([clip]));
    const canceled = await request('POST', `posts/${id}/cancel`, { expectedVersion: version });
    const { version: expectedVersion } = (await canceled.json()) as PostDto;
    const body = { expectedVersion, title: 'Nový názov' };
    await run();
    await pass(24.1);
    const change = () => call('PATCH', `posts/${id}`, ownerAuth, body).then(answerOf);
    expect(await clearingFirst(change)).toEqual([tally({ cleared: 1 }), 'ok']);
    expect(await now(clip)).toBe('cleared');
  });
});

describe('the first step', () => {
  it('takes the key of the file before the video, so it never queues for the row with a delete', async () => {
    let before: string | undefined;
    const counts = await whileHeld(
      owner,
      (trx) => lockStorageKeys(trx, [clip.key]),
      () => run(),
      async () => {
        before = await now(clip);
      },
    );
    expect(before).toBe('waits');
    expect(counts).toEqual(tally({ cleared: 1 }));
  });
});

describe('the second step', () => {
  const begun = () =>
    query(sql`update media_assets set original_purged_at = now(), free_since = null
               where id = ${clip.id}`);

  it('leaves the file to an upload that is about to put it back', async () => {
    await begun();
    expect(await inOrder(REJECTED, uploadAgain, () => run())).toEqual([
      'duplicate',
      tally({ left: 1 }),
    ]);
    expect(await now(clip)).toBe('waits');
    expect(await run()).toEqual(tally());
  });

  it('makes an upload that comes too late begin again, instead of a row without a file', async () => {
    await begun();
    const late = () => uploadAgain().catch((err: Error) => err.name);
    expect(await inOrder(ENDED, () => run(), late)).toEqual([
      tally({ cleared: 1 }),
      'StoredObjectMissing',
    ]);
    expect(await now(clip)).toBe('cleared');
  });

  it('ends before the workspace is closed', async () => {
    await begun();
    expect((await inOrder(ENDED, () => run(), closing))[0]).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
    await opening();
  });
});

const deps = () => ({ db, log: deletionLogIn(dir, logger) });
const closing = () => close(deps(), { workspaceId, name: null }, OPERATOR_SOURCE);
const opening = () => undo(deps(), workspaceId, OPERATOR_SOURCE);
const off = () => turnOn(null);
const exporting = () => request('POST', 'exports');
const CLOSED = 'close (the workspace)';

describe('whatever stops the clearing of a workspace', () => {
  afterEach(async () => {
    await query(sql`delete from workspace_exports`);
    const [closed] = await query(sql`
      select from workspaces where id = ${workspaceId} and deletion_requested_at is not null`);
    if (closed !== undefined) await opening();
  });

  it.each([
    ['changeDays (the setting)', audited('media_clearing.updated'), off],
    ['requestExport', audited('workspace.export_requested'), exporting],
    [CLOSED, audited('workspace.deletion_requested'), closing],
  ] as const)('a moment before it keeps the file: %s', async (_function, gate, event) => {
    const [, counts] = await eventFirst<unknown>(gate, clip, event);
    expect(counts).toEqual(tally());
    expect(await now(clip)).toBe('waits');
  });

  it.each([
    ['changeDays (the setting)', off],
    ['requestExport', exporting],
  ] as const)('a moment later waits for that one video: %s', async (_function, event) => {
    expect((await clearingFirst<unknown>(event))[0]).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  // The closing may come between the two steps, and then the file stays until the workspace is opened again.
  it(`a moment later waits for that one video: ${CLOSED}`, async () => {
    await clearingFirst(closing);
    expect(await now(clip)).toMatch(/^begun$|^cleared$/);
    await opening();
    await run();
    expect(await now(clip)).toBe('cleared');
  });

  it('starts every wait again before the next run looks at one: confirmClearing', async () => {
    await query(sql`update workspace_media_settings set paused_at = now()`);
    const confirm = () => request('POST', 'media-clearing/confirm');
    const [, counts] = await inOrder(audited('media_clearing.confirmed'), confirm, () => run());
    expect(counts).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await pass(23.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });
});

describe('the clocks', () => {
  const saving = (first: Video, second: Video) =>
    call('POST', 'posts', ownerAuth, { items: [item(second, first)] }).then(answerOf);

  it('don’t start for a video that a draft took after the run had looked at it', async () => {
    const other = await video();
    await sent(other);
    await beginVisit(db, workspaceId);
    const hold = (trx: TenantDb) =>
      sql`select from workspace_media_settings where workspace_id = ${workspaceId} for update`.execute(
        trx,
      );
    const save = () => call('POST', 'posts', ownerAuth, { items: [item(other)] }).then(answerOf);
    await whileHeld(
      owner,
      hold,
      () => dueVideos(db, workspaceId),
      async () => expect(await save()).toBe('ok'),
    );
    expect(await now(other)).toBe('stored');
  });

  it('all start again without waiting for a video that is being converted', async () => {
    await turnOn(null);
    await query(sql`insert into media_assets (workspace_id, kind, state, storage_key)
                    values (${workspaceId}, 'video', 'processing', repeat('c', 64))`);
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`select from media_assets where storage_key = repeat('c', 64) for update`.execute(
        trx,
      );
      await turnOn(1);
    });
    expect(await now(clip)).toBe('stored');
  });

  it('start in the next run for a video that somebody holds, and nobody waits for it', async () => {
    const [free, taken] = [await video(), await video()];
    await sent(free, taken);
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`select from media_assets where id = ${taken.id} for key share`.execute(trx);
      expect(await run()).toEqual(tally({ cleared: 1 }));
    });
    expect([await now(free), await now(taken)]).toEqual(['waits', 'stored']);
    await run();
    expect(await now(taken)).toBe('waits');
  });

  // While somebody holds the second video, whoever waits for it has the first one already.
  it.each([
    ['a draft, whose hold on them lets others hold them too', () => run(), saving],
    ['turning clearing on', async () => [await run(), await off()], () => turnOn(1)],
  ])('are taken in the order of the ids by %s', async (_by, prepare, take) => {
    const [first, second] = [await video(), await video()].sort((a, b) => (a.id < b.id ? -1 : 1));
    if (first === undefined || second === undefined) throw new Error('no videos');
    await sent(second, first);
    await prepare();
    const lock =
      ({ id }: Video, wait: 'skip locked' | '') =>
      (trx: TenantDb) =>
        sql`select from media_assets where id = ${id} for no key update ${sql.raw(wait)}`.execute(
          trx,
        );
    let free: number | undefined;
    await whileHeld<unknown>(
      owner,
      lock(second, ''),
      () => take(first, second),
      async () => {
        free = (await owner.withActor(SYSTEM, lock(first, 'skip locked'))).rows.length;
      },
    );
    expect(free).toBe(0);
  });
});

describe('two at once', () => {
  it('two runs clear a video once', async () => {
    const [one, other] = await clearingFirst(() => run());
    expect(one.cleared + other.cleared).toBe(1);
    expect(await now(clip)).toBe('cleared');
    const trail = await query(sql`
      select from audit_events where resource_id = ${clip.id} and action = 'media.cleared'`);
    expect(trail).toHaveLength(1);
  });
});
