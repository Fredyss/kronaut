import type { StateReason, VideoLimits } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MAX_ATTEMPTS } from '../plan.ts';
import { type PublishDeps, runPublish } from '../task.ts';
import {
  fake,
  fixture,
  owner,
  publish,
  publishUsing,
  SYSTEM,
  seed,
  sends,
  startHarness,
  stopHarness,
  type UseMedia,
  updateDestination,
  workspaceId,
} from '../testing/harness.ts';
import type { Seeded, SeedOptions } from '../testing.ts';

const PICTURE = Buffer.from('the picture');
const OTHER = Buffer.from('the pixture');
const MEDIA_DAMAGED: StateReason = 'media_damaged';

const NETWORKS: readonly (readonly [string, UseMedia])[] = [
  ['takes uploads', (ctx, id) => ctx.media.read(id)],
  ['fetches by link', (ctx, id) => ctx.media.signedUrl(id)],
];

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-files');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

async function postWithPicture(options: SeedOptions = {}) {
  const image = await fixture.storeImage(PICTURE);
  const { storage_key: key } = await asset(image.assetId);
  const seeded = await seed({ ...options, media: [image] });
  return { seeded, key, assetId: image.assetId };
}

const asset = (id: string) =>
  owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', 'damaged_at'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );

const outcome = (seeded: Seeded) =>
  owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'last_error_code', 'attempt_count'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );

async function store(key: string, bytes: Uint8Array) {
  await fixture.store.delete(key);
  await putBytes(fixture.store, key, bytes);
}

const makeDue = (seeded: Seeded) =>
  updateDestination(seeded, sql`run_at = now() - interval '1 second'`);

const PUBLISHED = { state: 'published', state_reason: null };
const DAMAGED = { state: 'failed', state_reason: MEDIA_DAMAGED, last_error_code: 'media_damaged' };
const WAITS = { state: 'retry_wait', state_reason: 'transient_error' };

describe.each(NETWORKS)('a post on a network that %s', (_, use) => {
  const network = vi.fn(use);
  let deps: PublishDeps;

  beforeAll(() => {
    deps = publishUsing(network);
  });

  it('ends before the send when its file has other bytes, also when nobody marked it', async () => {
    const { seeded, key, assetId } = await postWithPicture();
    await store(key, OTHER);
    network.mockClear();
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject({ ...DAMAGED, attempt_count: 1 });
    expect((await asset(assetId)).damaged_at).toBeInstanceOf(Date);
    expect(network).not.toHaveBeenCalled();
    expect(await sends(seeded)).toEqual([]);
  });

  it('goes out when its file is missing at the first try and back at the second', async () => {
    const { seeded, key, assetId } = await postWithPicture();
    await fixture.store.delete(key);
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject({ ...WAITS, attempt_count: 1 });
    expect((await asset(assetId)).damaged_at).toBeInstanceOf(Date);
    await store(key, PICTURE);
    await makeDue(seeded);
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject({ ...PUBLISHED, last_error_code: null });
    expect((await asset(assetId)).damaged_at).toBeNull();
  });

  it('names the file when that is still missing at the last try', async () => {
    const { seeded, key } = await postWithPicture({ attemptCount: MAX_ATTEMPTS - 1 });
    await fixture.store.delete(key);
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject(DAMAGED);
  });
});

describe('a video whose cover has other bytes', () => {
  const FILES = { mimes: ['image/png'], maxBytes: 1_000_000 };
  const VIDEO = { ...FILES, minDurationMs: 0, maxDurationMs: 60_000 };

  async function publishWithBadCover(video: VideoLimits) {
    const { altText: _, kind, transform, ...cover } = await fixture.storeImage(PICTURE);
    const main = await fixture.storeImage(OTHER);
    const seeded = await seed({ media: [{ ...main, cover }] });
    await store((await asset(cover.assetId)).storage_key, OTHER);
    const postTypes = fake.manifest.postTypes.map((one) => ({
      ...one,
      media: { ...one.media, video },
    }));
    const network = vi.fn<UseMedia>((ctx, id) => ctx.media.read(id));
    await publish(seeded, publishUsing(network, { manifest: { ...fake.manifest, postTypes } }));
    return { seeded, cover, network };
  }

  it('ends before the send on a network that shows covers', async () => {
    const video = { ...VIDEO, cover: { ...FILES, shows: [] } };
    const { seeded, cover, network } = await publishWithBadCover(video);
    expect(await outcome(seeded)).toMatchObject(DAMAGED);
    expect((await asset(cover.assetId)).damaged_at).toBeInstanceOf(Date);
    expect(network).not.toHaveBeenCalled();
  });

  it('goes out on a network that takes none', async () => {
    const { seeded, cover } = await publishWithBadCover(VIDEO);
    expect(await outcome(seeded)).toMatchObject(PUBLISHED);
    expect((await asset(cover.assetId)).damaged_at).toBeNull();
  });
});

// Good at the check, and other bytes once the broker reads it.
function swappedFor(bytes: Uint8Array): Partial<MediaStore> {
  return {
    async open(key) {
      await store(key, bytes);
      return await fixture.store.open(key);
    },
  };
}

describe('a file that changes after the check', () => {
  it('stops the send, and the next try says what is wrong with it', async () => {
    const { seeded } = await postWithPicture();
    const files = { store: { ...fixture.store, ...swappedFor(OTHER) } };
    const deps = publishUsing((ctx, id) => ctx.media.read(id), { files });
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject(WAITS);
    await makeDue(seeded);
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject({ ...DAMAGED, attempt_count: 2 });
  });
});

describe('a run that ends during the check', () => {
  // Goes on only once somebody ends it, as a large file would.
  function checking(started: () => unknown): Partial<PublishDeps> {
    return {
      store: {
        ...fixture.store,
        async check(_key, _sha256, signal) {
          await started();
          return await new Promise((_, reject) => {
            const end = () => reject(signal?.reason);
            if (signal?.aborted === true) end();
            else signal?.addEventListener('abort', end, { once: true });
          });
        },
      },
    };
  }

  it('counts for nothing when the worker stops', async () => {
    const { seeded, assetId } = await postWithPicture();
    const stop = new AbortController();
    const deps = publishUsing((ctx, id) => ctx.media.read(id));
    const job = { workspaceId, id: seeded.destinationId };
    await runPublish({ ...deps, ...checking(() => stop.abort()) }, job, stop.signal);
    expect(await outcome(seeded)).toMatchObject({ state: 'retry_wait', attempt_count: 0 });
    expect((await asset(assetId)).damaged_at).toBeNull();
  });

  it('leaves the post to the one who took it over', async () => {
    const { seeded, assetId } = await postWithPicture();
    const network = vi.fn();
    const taken = () => updateDestination(seeded, sql`claimed_attempt_id = gen_random_uuid()`);
    await publish(seeded, { ...publishUsing(network), ...checking(taken), heartbeatMs: 5 });
    expect(await outcome(seeded)).toMatchObject({ state: 'publishing', attempt_count: 1 });
    expect((await asset(assetId)).damaged_at).toBeNull();
    expect(network).not.toHaveBeenCalled();
  });
});

it('says why the broker could not use a file that is good in the app', async () => {
  const { seeded } = await postWithPicture();
  const logged: unknown[] = [];
  const logger = pino({ level: 'warn' }, { write: (line) => logged.push(JSON.parse(line)) });
  const open = () => Promise.reject(new Error('no permission'));
  const files = { store: { ...fixture.store, open } };
  const deps = publishUsing((ctx, id) => ctx.media.read(id), { files, logger });
  await publish(seeded, { ...deps, logger });
  expect(await outcome(seeded)).toMatchObject(WAITS);
  const { destinationId } = seeded;
  expect(logged).toMatchObject([
    { destinationId, err: { stack: expect.stringContaining('no permission') } },
    { destinationId, msg: 'the broker could not use a file that was good in the app' },
  ]);
});

it('tries again without a counted attempt when the check itself fails', async () => {
  const { seeded } = await postWithPicture();
  const check = () => Promise.reject(new Error('the check broke'));
  const deps = publishUsing((ctx, id) => ctx.media.read(id));
  await publish(seeded, { ...deps, store: { ...deps.store, check } });
  expect(await outcome(seeded)).toMatchObject({ state: 'retry_wait', attempt_count: 0 });
});

describe('a post that the network is still processing', () => {
  async function processing() {
    const post = await postWithPicture();
    fake.script({ kind: 'pending', pollAfterMs: 1000, checkpoint: { upload: 'u-1' } });
    await publish(post.seeded);
    expect(await outcome(post.seeded)).toMatchObject({ state_reason: 'provider_processing' });
    await makeDue(post.seeded);
    return post;
  }

  it('goes out without its file, which the network has already', async () => {
    const { seeded, key } = await processing();
    await fixture.store.delete(key);
    fake.script({ kind: 'publish' });
    await publish(seeded);
    expect(await outcome(seeded)).toMatchObject(PUBLISHED);
  });

  it.each([
    ['the answer got lost on the way', { kind: 'transient' }],
    [
      'it was asked too often',
      { kind: 'rate_limited', scope: 'account', resetAt: Temporal.Now.instant() },
    ],
  ] as const)('goes out without its file, also when %s', async (_, error) => {
    const { seeded, key } = await processing();
    await fixture.store.delete(key);
    fake.script({ kind: 'fail', error, at: 'before_public' }, { kind: 'publish' });
    await publish(seeded);
    expect(await outcome(seeded)).toMatchObject({ state: 'retry_wait' });
    await makeDue(seeded);
    await publish(seeded);
    expect(await outcome(seeded)).toMatchObject(PUBLISHED);
  });

  it.each(NETWORKS)('gets a checked file on a network that %s once more', async (_, use) => {
    const { seeded } = await processing();
    await publish(seeded, publishUsing(use));
    expect(await outcome(seeded)).toMatchObject(PUBLISHED);
  });

  it.each(NETWORKS)('ends when a network that %s needs the damaged file again', async (_, use) => {
    const { seeded, key } = await processing();
    await store(key, OTHER);
    await publish(seeded, publishUsing(use));
    expect(await outcome(seeded)).toMatchObject(DAMAGED);
  });
});

describe('a try after one that failed', () => {
  async function linksOfNextTry(edited: boolean) {
    const { seeded } = await postWithPicture();
    fake.script({ kind: 'fail', error: { kind: 'transient' }, at: 'before_public' });
    await publish(seeded);
    if (edited) {
      await owner.withActor(SYSTEM, async (trx) => {
        await sql`set local session_replication_role = replica`.execute(trx);
        await sql`update publish_attempts set post_version = post_version + 1
                   where destination_id = ${seeded.destinationId}`.execute(trx);
      });
    }
    await makeDue(seeded);
    const deps = publishUsing((ctx, id) => ctx.media.signedUrl(id));
    const call = vi.spyOn(deps.broker, 'call');
    await publish(seeded, deps);
    expect(await outcome(seeded)).toMatchObject(PUBLISHED);
    return call.mock.calls
      .filter(([action]) => action === 'publish.run')
      .map(([, input]) => (input as { media: unknown[] }).media.length);
  }

  it('asks without the file first, because the network may have it', async () => {
    expect(await linksOfNextTry(false)).toEqual([0, 1]);
  });

  it('brings the file at once when the text it was for is another one', async () => {
    expect(await linksOfNextTry(true)).toEqual([1]);
  });
});

it('keeps the live first part when the file of a later one is damaged', async () => {
  const image = await fixture.storeImage(PICTURE);
  const { storage_key: key } = await asset(image.assetId);
  await store(key, OTHER);
  const media = fake.manifest.postTypes[0]?.media;
  if (media === undefined) throw new Error('the fake network has no post type');
  fake.configureChain({ thread: { maxItems: 5, media } });
  const seeded = await seed({ items: [{ role: 'thread', text: 'druha cast', media: [image] }] });
  fake.script({ kind: 'publish' });
  await publish(seeded);
  await makeDue(seeded);
  await publish(seeded);
  expect(await outcome(seeded)).toMatchObject({
    state_reason: 'thread_incomplete',
    last_error_code: 'media_damaged',
  });
  expect((await sends(seeded))[1]?.send_id ?? null).toBeNull();
});
