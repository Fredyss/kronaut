import { Readable } from 'node:stream';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  fixture,
  owner,
  publishUsing,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  type UseMedia,
} from '../../steps/publish/testing/harness.ts';
import { TEST_MEDIA_ORIGIN } from '../../testing/broker.ts';
import { createMediaRoom, type MediaFiles } from './media.ts';
import { invalid, record, run, SETTLED } from './testing.ts';

const PICTURE = new TextEncoder().encode('the picture');
const OTHER = new TextEncoder().encode('the pixture');
const SIZE = PICTURE.byteLength;

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-media');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

// Gives the files in turn, and the last one from then on.
function storeOf(...files: readonly (Uint8Array | null)[]): MediaStore {
  let reads = 0;
  const open = async () => {
    const bytes = files[Math.min(reads++, files.length - 1)];
    if (bytes === null || bytes === undefined) return null;
    return { stream: Readable.from([Buffer.from(bytes)]), size: bytes.byteLength };
  };
  return { open } as unknown as MediaStore;
}

const brokerUsing = (use: UseMedia, files: Partial<MediaFiles>) =>
  publishUsing(use, { files }).broker;

async function postWithPicture() {
  const image = await fixture.storeImage(PICTURE);
  return { image, seeded: await seed({ media: [image] }) };
}

const readTwice: UseMedia = async (ctx, id) => {
  await ctx.media.read(id);
  await ctx.media.read(id);
};

describe('a file of a post', () => {
  it('is read as often as the network needs it', async () => {
    const { seeded } = await postWithPicture();
    const broker = brokerUsing(readTwice, { store: storeOf(PICTURE) });
    expect(await run(seeded, { broker })).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed' });
  });

  it.each([
    ['was swapped before it is read', [OTHER]],
    ['was swapped between two reads', [PICTURE, OTHER]],
    ['was swapped for one of another size', [new Uint8Array(SIZE + 1)]],
    ['is missing', [null]],
  ])('stops the send when it %s, and says that it is the file', async (_, files) => {
    const { seeded } = await postWithPicture();
    const broker = brokerUsing(readTwice, { store: storeOf(...files) });
    expect(await run(seeded, { broker })).toEqual({ kind: 'no_file' });
    expect(await record(seeded)).toMatchObject({ state: 'ready', send_id: null });
  });

  it('can’t be a file that the post doesn’t name', async () => {
    const { seeded } = await postWithPicture();
    const other = await fixture.storeImage(OTHER);
    const broker = brokerUsing((ctx) => ctx.media.read(other.assetId), {});
    expect(await run(seeded, { broker })).toMatchObject({ kind: 'failed' });
    expect(await record(seeded)).toMatchObject({ state: 'ready' });
  });
});

describe('a link to a file of a post', () => {
  async function linked(url: (key: string) => string) {
    const { image, seeded } = await postWithPicture();
    const { storage_key } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('media_assets')
        .select('storage_key')
        .where('id', '=', image.assetId)
        .executeTakeFirstOrThrow(),
    );
    const seen: string[] = [];
    const broker = brokerUsing(async (ctx, id) => seen.push(await ctx.media.signedUrl(id)), {});
    const media = [{ id: image.assetId, url: url(storage_key) }];
    return { answer: await run(seeded, { broker, media }), seen, storage_key };
  }

  it('is handed to the network', async () => {
    const { answer, seen, storage_key } = await linked(
      (key) => `${TEST_MEDIA_ORIGIN}/m/${key}?s=1`,
    );
    expect(answer).toEqual(SETTLED);
    expect(seen).toEqual([`${TEST_MEDIA_ORIGIN}/m/${storage_key}?s=1`]);
  });

  async function postWithCover() {
    const video = await fixture.storeImage(PICTURE);
    const picture = await fixture.storeImage(OTHER);
    const { assetId, sha256, mime, bytes, aiGenerated } = picture;
    const cover = { assetId, sha256, mime, bytes, aiGenerated };
    const seeded = await seed({ media: [{ ...video, cover }] });
    const { storage_key: key } = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('media_assets')
        .select('storage_key')
        .where('id', '=', assetId)
        .executeTakeFirstOrThrow(),
    );
    return { assetId, sha256, seeded, url: `${TEST_MEDIA_ORIGIN}/m/${key}?s=1` };
  }

  it('is handed to the network for the cover of a video too', async () => {
    const { assetId, sha256, seeded, url } = await postWithCover();
    const seen: string[] = [];
    const broker = brokerUsing(async (ctx) => {
      seen.push(await ctx.media.signedUrl(assetId));
      expect(await ctx.media.read(assetId)).toEqual(OTHER);
    }, {});
    expect(await run(seeded, { broker, media: [{ id: assetId, url }] })).toEqual(SETTLED);
    expect(seen).toEqual([url]);
    expect((await record(seeded))?.media).toMatchObject([{ cover: { id: assetId, sha256 } }]);
  });

  it.each([
    ['is gone', storeOf(null)],
    ['has other bytes', storeOf(PICTURE)],
  ])('is never handed over for a cover whose file %s', async (_, store) => {
    const { assetId, seeded, url } = await postWithCover();
    const seen: string[] = [];
    const broker = brokerUsing(async (ctx) => seen.push(await ctx.media.signedUrl(assetId)), {
      store,
    });
    const media = [{ id: assetId, url }];
    expect(await run(seeded, { broker, media })).toEqual({ kind: 'no_file' });
    expect(seen).toEqual([]);
    expect(await record(seeded)).toMatchObject({ state: 'ready', send_id: null });
  });

  it('needs no second room for a cover in a run that has its room already', async () => {
    const { assetId, seeded, url } = await postWithCover();
    const broker = brokerUsing(
      async (ctx) => {
        await ctx.media.read(assetId);
        await ctx.media.signedUrl(assetId);
      },
      { room: createMediaRoom(SIZE) },
    );
    expect(await run(seeded, { broker, media: [{ id: assetId, url }] })).toEqual(SETTLED);
  });

  it('leaves the room it took to check a cover', async () => {
    const { assetId, seeded, url } = await postWithCover();
    const room = createMediaRoom(SIZE);
    const broker = brokerUsing(
      async (ctx) => {
        await ctx.media.signedUrl(assetId);
        const free = await room.take(SIZE, AbortSignal.timeout(1000));
        free();
      },
      { room },
    );
    expect(await run(seeded, { broker, media: [{ id: assetId, url }] })).toEqual(SETTLED);
  });

  it('is never handed over when the app sent one to somewhere else', async () => {
    const { answer, seen } = await linked((key) => `https://evil.example.test/m/${key}`);
    expect(answer).toEqual(invalid);
    expect(seen).toEqual([]);
  });
});

it('asks for the file when the app sent no link to it', async () => {
  const { seeded } = await postWithPicture();
  const broker = brokerUsing((ctx, id) => ctx.media.signedUrl(id), {});
  expect(await run(seeded, { broker, media: [] })).toEqual({ kind: 'no_file' });
  expect(await record(seeded)).toMatchObject({ state: 'ready', send_id: null });
});

describe('several videos at once', () => {
  it('are never in memory beyond the room, and all go out', async () => {
    let held = 0;
    let most = 0;
    const slowly: UseMedia = async (ctx, id) => {
      const { byteLength } = await ctx.media.read(id);
      held += byteLength;
      most = Math.max(most, held);
      await new Promise((resolve) => setTimeout(resolve, 50));
      held -= byteLength;
    };
    const posts = await Promise.all(Array.from({ length: 5 }, postWithPicture));
    const room = createMediaRoom(2 * SIZE);
    const broker = brokerUsing(slowly, { store: storeOf(PICTURE), room });
    const answers = await Promise.all(posts.map(({ seeded }) => run(seeded, { broker })));
    expect(answers).toEqual(posts.map(() => SETTLED));
    expect(most).toBe(2 * SIZE);
  });
});
