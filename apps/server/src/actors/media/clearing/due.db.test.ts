import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  fetched,
  inMinutes,
  owner,
  ownerId,
  SYSTEM,
  scheduleCall,
  scheduled,
  stopPosts,
  store,
  TZ,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { internalDestination, moveTo } from '../../destinations/testing.ts';
import { closeHoursAgo } from '../check/testing.ts';
import {
  away,
  hoursLeft,
  now,
  pass,
  request,
  run,
  runAfterADay,
  startAnew,
  tally,
  turnOn,
} from './testing/runs.ts';
import { draftWith, query, sent, startClearing, type Video, video } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startClearing(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(startAnew);

async function trailOf({ id }: Video) {
  return await query(sql`
    select action, actor_kind, surface from audit_events where resource_id = ${id}
     order by occurred_at`);
}

describe('a video that went out and that nothing needs any more', () => {
  it('is deleted once the days are over, and its thumbnail, post and link stay', async () => {
    const clip = await video();
    const post = await sent(clip);
    expect(await hoursLeft(clip)).toBeNull();
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    expect(await hoursLeft(clip)).toBeCloseTo(24, 1);
    await pass(23.9);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    expect(await hoursLeft(clip)).toBeCloseTo(0.1, 1);
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
    expect(await store.has(clip.thumbnail.key)).toBe(true);
    const cleared = { action: 'media.cleared', actor_kind: 'system', surface: 'worker' };
    expect(await trailOf(clip)).toEqual([cleared]);
    const asset = await request('GET', `media/${clip.mediaId}`);
    expect(await asset.json()).toMatchObject({ original: 'cleared', clearsOn: null });
    const after = await fetched(post);
    expect(after.items[0]?.media).toMatchObject([{ mediaId: clip.mediaId }]);
    expect(after.destinations[0]?.remoteUrl).toBe('https://fake.example.test/live');
    expect(await run()).toEqual(tally());
  });

  it('waits as many days as the setting says', async () => {
    const clip = await video();
    await sent(clip);
    await turnOn(3);
    await run();
    await pass(71.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  // As when a channel was still being published while its post was deleted.
  it('waits from the last time it went out, also when that was after the wait began', async () => {
    const clip = await video();
    const post = await sent(clip);
    await run();
    await pass(25);
    const id = await internalDestination(post);
    await query(sql`update post_destinations set published_at = now() where id = ${id}`);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await pass(23.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  // From then on it is a wait like any other, so an outage counts for it too.
  it('begins its wait again at the next visit after that', async () => {
    const clip = await video();
    const post = await sent(clip);
    await run();
    await pass(200);
    const id = await internalDestination(post);
    await query(sql`update post_destinations set published_at = now() where id = ${id}`);
    await run();
    await pass(13);
    await away(11);
    expect(await run()).toEqual(tally());
    await pass(9.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
  });

  it('is deleted although a post that needed it was deleted', async () => {
    const clip = await video();
    await sent(clip);
    const draft = await draftWith([clip]);
    expect(await runAfterADay()).toEqual(tally());
    await request('DELETE', `posts/${draft.id}`);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
  });

  it('is deleted although the posts it went out in were deleted', async () => {
    const clip = await video();
    const post = await sent(clip);
    await request('PUT', `posts/${post.id}/evergreen`);
    await request('DELETE', `posts/${post.id}`);
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
  });

  it('is deleted although every channel of another post was canceled', async () => {
    const clip = await video();
    await sent(clip);
    const other = await scheduled(await draftWith([clip]));
    const { version } = other;
    await request('POST', `posts/${other.id}/cancel`, { expectedVersion: version });
    expect(await runAfterADay()).toEqual(tally({ cleared: 1 }));
  });
});

interface Sent {
  readonly clip: Video;
  readonly post: PostDto;
}

type Lift = () => Promise<unknown>;
type Obstacle = (sent: Sent) => Promise<Lift>;

const column = (clip: Video, name: 'damaged_at') => {
  const set = (value: 'now()' | 'null') => () =>
    query(sql`update media_assets set ${sql.ref(name)} = ${sql.raw(value)} where id = ${clip.id}`);
  return { on: set('now()'), off: set('null') };
};

const removing = (post: PostDto) => () => request('DELETE', `posts/${post.id}`);

async function anotherIn(clip: Video, state: 'failed' | 'unconfirmed' | 'blocked') {
  const post = await scheduled(await draftWith([clip]));
  await moveTo(await internalDestination(post), state);
  return removing(post);
}

function setThumbnail({ id }: Video, set: ReturnType<typeof sql>) {
  return query(sql`update media_renditions set ${set} where media_asset_id = ${id}`);
}

// A post of a series that went out, and the series hasn't made the next one yet.
async function repeating(clip: Video, state: 'active' | 'paused'): Promise<Lift> {
  const local = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  const repeat = { freq: 'daily' };
  const response = await scheduleCall(await draftWith([clip]), { ...local, repeat });
  const post = (await response.json()) as PostDto;
  await moveTo(await internalDestination(post), 'published');
  await query(sql`update post_series set state = ${state} where state = 'active'`);
  return () => request('POST', `series/${post.seriesId}/stop`);
}

const OF_THE_VIDEO: readonly (readonly [string, Obstacle])[] = [
  [
    'somebody kept it',
    async ({ clip }) => {
      await request('POST', `media/${clip.mediaId}/keep`);
      return () => request('DELETE', `media/${clip.mediaId}/keep`);
    },
  ],
  [
    'its file is marked as damaged',
    async ({ clip }) => {
      const damaged = column(clip, 'damaged_at');
      await damaged.on();
      return damaged.off;
    },
  ],
  ['a draft uses it', async ({ clip }) => removing(await draftWith([clip]))],
  [
    'a draft without a channel uses it',
    async ({ clip }) => removing(await draftWith([clip], { destinations: [] })),
  ],
  [
    'another post with it is scheduled',
    async ({ clip }) => removing(await scheduled(await draftWith([clip]))),
  ],
  ['another post with it failed', ({ clip }) => anotherIn(clip, 'failed')],
  ['another post with it is blocked', ({ clip }) => anotherIn(clip, 'blocked')],
  [
    'nobody knows whether another post with it went out',
    ({ clip }) => anotherIn(clip, 'unconfirmed'),
  ],
  [
    'its post is evergreen',
    async ({ post }) => {
      await request('PUT', `posts/${post.id}/evergreen`);
      return () => request('DELETE', `posts/${post.id}/evergreen`);
    },
  ],
  ['a series goes on with it', ({ clip }) => repeating(clip, 'active')],
  ['a paused series could go on with it', ({ clip }) => repeating(clip, 'paused')],
  [
    'its thumbnail is marked as damaged',
    async ({ clip }) => {
      await setThumbnail(clip, sql`damaged_at = now()`);
      return () => setThumbnail(clip, sql`damaged_at = null`);
    },
  ],
  [
    'it has no thumbnail of the right kind',
    async ({ clip }) => {
      await setThumbnail(clip, sql`transform_hash = sha256(transform_hash)`);
      return () =>
        setThumbnail(
          clip,
          sql`transform_hash = (select transform_hash from media_renditions
                                where media_asset_id <> ${clip.id} and purpose = 'thumb_768' limit 1)`,
        );
    },
  ],
];

describe('a video isn’t deleted, however long it lies there, while', () => {
  it.each(OF_THE_VIDEO)('%s', async (_while, hold) => {
    const [clip, other] = [await video(), await video()];
    const post = await sent(clip);
    await sent(other);
    const lift = await hold({ clip, post });
    await run();
    expect([await now(clip), await now(other)]).toEqual(['stored', 'waits']);
    await pass(24.1);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect([await now(clip), await now(other)]).toEqual(['stored', 'cleared']);
    await pass(1000);
    expect(await run()).toEqual(tally());
    await lift();
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await pass(24.1);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('it lies in the library and never went out', async () => {
    const clip = await video();
    expect(await runAfterADay()).toEqual(tally());
    expect(await now(clip)).toBe('stored');
  });
});

async function setPause(on: boolean) {
  const reason = on ? 'operator' : null;
  await query(sql`update instance_state set publishing_paused = ${on}, paused_reason = ${reason}`);
}

const closed = (hoursAgo: number | null) =>
  owner.withActor(SYSTEM, (trx) => closeHoursAgo(trx, workspaceId, hoursAgo));

async function exporting(state: 'queued' | 'running'): Promise<Lift> {
  const id = randomUUID();
  await query(sql`
    insert into workspace_exports (workspace_id, id, requested_by_user_id, state, run_id, started_at)
    values (${workspaceId}, ${id}, ${ownerId}, ${state}, gen_random_uuid(), now())`);
  return () =>
    query(sql`update workspace_exports
                            set state = 'failed', error_code = 'internal', finished_at = now()
                          where id = ${id}`);
}

const OF_THE_WORKSPACE: readonly (readonly [string, () => Promise<Lift>])[] = [
  [
    'publishing is paused',
    async () => {
      await setPause(true);
      return () => setPause(false);
    },
  ],
  [
    'the workspace is closed',
    async () => {
      await closed(1);
      return () => closed(null);
    },
  ],
  ['an export waits to begin', () => exporting('queued')],
  ['an export runs', () => exporting('running')],
  [
    'clearing waits to be confirmed after a restore',
    async () => {
      const set = (value: 'now()' | 'null') => () =>
        query(sql`update workspace_media_settings set paused_at = ${sql.raw(value)}`);
      await set('now()')();
      return set('null');
    },
  ],
];

describe('no video of a workspace is deleted while', () => {
  it.each(OF_THE_WORKSPACE)('%s, not even one that is due', async (_while, hold) => {
    const clip = await video();
    await sent(clip);
    await run();
    await pass(24.1);
    const lift = await hold();
    expect(await run()).toEqual(tally());
    await pass(1000);
    expect(await run()).toEqual(tally());
    expect(await now(clip)).toBe('waits');
    await lift();
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });

  it('the setting is off', async () => {
    const clip = await video();
    await sent(clip);
    await turnOn(null);
    expect(await runAfterADay()).toEqual(tally());
    expect(await now(clip)).toBe('stored');
  });

  it('the setting changed less than 24 hours ago', async () => {
    const clip = await video();
    await sent(clip);
    await turnOn(2);
    await run();
    await pass(47);
    await turnOn(1);
    expect(await run()).toEqual(tally());
    await pass(23.9);
    expect(await run()).toEqual(tally());
    await pass(0.2);
    expect(await run()).toEqual(tally({ cleared: 1 }));
    expect(await now(clip)).toBe('cleared');
  });
});
