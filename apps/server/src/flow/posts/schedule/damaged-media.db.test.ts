import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  act,
  destinationRow,
  internalDestination,
  moveTo,
} from '../../../actors/destinations/testing.ts';
import { insertSends } from '../../../records/sends/testing.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { image, insertFile } from '../draft/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  CLI,
  call,
  create,
  doc,
  errorOf,
  fake,
  inMinutes,
  insertAccount,
  insertMedia,
  owner,
  ownerAuth,
  requestCall,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  store,
  TZ,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const internal = (media: string) => decodePublicId('media', media) ?? '';

const rowOf = (media: string) =>
  owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', 'damaged_at'])
      .where('id', '=', internal(media))
      .executeTakeFirstOrThrow(),
  );

function setMark(media: string) {
  return owner.withActor(CLI, (trx) =>
    sql`update media_assets set damaged_at = now() where id = ${internal(media)}`.execute(trx),
  );
}

const HERE = () => ({ accountId: accountA, publishType: 'post' });
const using = (mediaId: string) => [{ doc: doc('S obrázkom'), media: [{ mediaId }] }];
const at = () => ({ scheduleLocal: inMinutes(120), scheduleTz: TZ });
const instant = () => ({ mode: 'instant', ...at() });

// Sets a post up while its file is good, and gives the request that is made once it isn't.
type Prepare = (media: string) => Promise<() => Promise<Response>>;

const withDraft =
  (use: (post: PostDto) => Promise<Response>): Prepare =>
  async (media) => {
    const post = await create(ownerAuth, { items: using(media), destinations: [HERE()] });
    return () => use(post);
  };

const importing =
  (path: string): Prepare =>
  async (media) => {
    const rows = [{ items: using(media), destinations: [HERE()], schedule: instant() }];
    return () => call('POST', path, ownerAuth, { rows });
  };

const move: Prepare = async (media) => {
  const draft = await create(ownerAuth, { items: using(media), destinations: [HERE()] });
  const post = await scheduled(draft);
  const body = { expectedVersion: post.version, scheduleLocal: inMinutes(180), scheduleTz: TZ };
  return () => call('POST', `posts/${post.id}/reschedule`, ownerAuth, body);
};

const sendAgain: Prepare = async (media) => {
  const draft = await create(ownerAuth, { items: using(media), destinations: [HERE()] });
  const post = await scheduled(draft);
  const destinationId = await internalDestination(post);
  await moveTo(destinationId, 'failed');
  const { version } = await destinationRow(destinationId);
  const target = { post, destinationId, publicId: post.destinations[0]?.id ?? '', version };
  return () => act(target, 'send-again', { mode: 'asap' });
};

const repeating = () => ({ ...instant(), repeat: { freq: 'daily', count: 3 } });
const evergreen = (post: PostDto) => call('PUT', `posts/${post.id}/evergreen`, ownerAuth, {});
const AT_POST = 'destinations.0.items.0.media.0';
const AT_ROW = `body.rows.0.${AT_POST}`;

const USES: readonly (readonly [string, Prepare, string])[] = [
  ['scheduled', withDraft((post) => scheduleCall(post, instant())), AT_POST],
  ['made a series', withDraft((post) => scheduleCall(post, repeating())), AT_POST],
  ['sent to approval', withDraft((post) => requestCall(post, { schedule: at() })), AT_POST],
  ['marked evergreen', withDraft(evergreen), AT_POST],
  ['moved to another time', move, AT_POST],
  ['sent again', sendAgain, AT_POST],
  ['imported', importing('post-imports'), AT_ROW],
  ['checked before an import', importing('post-imports/checks'), AT_ROW],
];

describe('a post with a marked file', () => {
  it.each(USES)('can’t be %s while the file is away', async (_, prepare, path) => {
    const media = await insertMedia('ready');
    const ask = await prepare(media);
    await setMark(media);
    await store.delete((await rowOf(media)).storage_key);
    const response = await ask();
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([{ path, code: 'media_damaged' }]);
    expect((await rowOf(media)).damaged_at).toBeInstanceOf(Date);
  });

  it.each(USES)('can be %s once the file is back, before the daily look', async (_, prepare) => {
    const media = await insertMedia('ready');
    const ask = await prepare(media);
    await setMark(media);
    expect((await ask()).ok).toBe(true);
  });

  it('keeps the mark when somebody schedules it with a good file, until the next preflight', async () => {
    const media = await insertMedia('ready');
    const draft = () => create(ownerAuth, { items: using(media), destinations: [HERE()] });
    const [post, other] = [await draft(), await draft()];
    await setMark(media);
    expect((await scheduleCall(post, instant())).ok).toBe(true);
    expect((await rowOf(media)).damaged_at).toBeInstanceOf(Date);
    expect((await call('GET', `posts/${other.id}/preflight`, ownerAuth)).ok).toBe(true);
    expect((await rowOf(media)).damaged_at).toBeNull();
  });

  it('is named by the preflight', async () => {
    const media = await insertMedia('ready');
    const ask = await withDraft((post) => call('GET', `posts/${post.id}/preflight`, ownerAuth))(
      media,
    );
    const issues = async () => ((await (await ask()).json()) as { issues: unknown }).issues;
    await setMark(media);
    expect(await issues()).toEqual([]);
    await setMark(media);
    await store.delete((await rowOf(media)).storage_key);
    expect(await issues()).toEqual([{ path: AT_POST, code: 'media_damaged' }]);
  });
});

describe('an import with a marked file as the cover of a video', () => {
  const AT_COVER = `${AT_ROW}.cover`;
  let instagram: string;

  beforeAll(async () => {
    instagram = await insertAccount('Instagram', workspaceId, 'instagram');
  });

  async function withCover(path: string) {
    const video = await insertFile({ kind: 'video', mime: 'video/mp4' });
    const cover = await image();
    const items = [
      { doc: doc('S titulkou'), media: [{ mediaId: video, cover: { mediaId: cover } }] },
    ];
    const destinations = [{ accountId: instagram, publishType: 'reel' }];
    const rows = [{ items, destinations, schedule: instant() }];
    await setMark(cover);
    return { cover, ask: () => call('POST', path, ownerAuth, { rows }) };
  }

  it.each(['post-imports', 'post-imports/checks'])(
    'is refused by %s while the file is away, and taken once it is back',
    async (path) => {
      const good = await withCover(path);
      expect((await good.ask()).ok).toBe(true);
      const { cover, ask } = await withCover(path);
      await store.delete((await rowOf(cover)).storage_key);
      const response = await ask();
      expect(response.status).toBe(422);
      const details = [{ path: AT_COVER, code: 'media_damaged' }];
      expect((await errorOf(response)).details).toEqual(details);
    },
  );
});

function takeThreads() {
  const media = fake.manifest.postTypes[0]?.media;
  if (media === undefined) throw new Error('the fake network has no post type');
  fake.configureChain({ thread: { maxItems: 5, media } });
}

describe('a reply under a main post that is live already', () => {
  beforeEach(takeThreads);
  afterEach(() => fake.configureChain({}));

  async function failedReply(main: string, reply: string) {
    const items = [...using(main), { role: 'thread', ...using(reply)[0] }];
    const post = await scheduled(await create(ownerAuth, { items, destinations: [HERE()] }));
    const destinationId = await internalDestination(post);
    const states = ['confirmed', 'failed'];
    await owner.withActor(CLI, async (trx) => {
      await trx
        .insertInto('destination_items')
        .values(
          states.map((state, position) => ({
            ...{ workspace_id: workspaceId, destination_id: destinationId, position, state },
            ...{ role: position === 0 ? 'main' : 'thread', send_started_at: new Date() },
            remote_id: state === 'confirmed' ? 'r-0' : null,
          })),
        )
        .execute();
      await insertSends(trx, destinationId, states);
    });
    await moveTo(destinationId, 'failed');
    const { version } = await destinationRow(destinationId);
    const target = { post, destinationId, publicId: post.destinations[0]?.id ?? '', version };
    return () => act(target, 'send-again', { mode: 'asap' });
  }

  async function lose(media: string) {
    await setMark(media);
    await store.delete((await rowOf(media)).storage_key);
  }

  it('is sent again although the file of the main post is away', async () => {
    const [main, reply] = [await insertMedia('ready'), await insertMedia('ready')];
    const ask = await failedReply(main, reply);
    await lose(main);
    expect((await ask()).status).toBe(200);
  });

  it('is refused while its own file is away', async () => {
    const [main, reply] = [await insertMedia('ready'), await insertMedia('ready')];
    const ask = await failedReply(main, reply);
    await lose(reply);
    const { details } = await errorOf(await ask());
    expect(details).toEqual([{ path: 'destinations.0.items.1.media.0', code: 'media_damaged' }]);
  });
});

describe('a damaged file in the second part of a thread', () => {
  afterEach(() => fake.configureChain({}));

  async function inSecondPart() {
    const reply = await insertMedia('ready');
    const items = [{ doc: doc('Prvý') }, { role: 'thread', ...using(reply)[0] }];
    const post = await create(ownerAuth, { items, destinations: [HERE()] });
    await setMark(reply);
    await store.delete((await rowOf(reply)).storage_key);
    return post;
  }

  it('changes nothing on a network that leaves this part out', async () => {
    const post = await inSecondPart();
    expect((await evergreen(post)).status).toBe(200);
    expect((await scheduleCall(post, instant())).status).toBe(200);
  });

  it('stops the post on a network that takes threads', async () => {
    takeThreads();
    const post = await inSecondPart();
    const details = [{ path: 'destinations.0.items.1.media.0', code: 'media_damaged' }];
    expect((await errorOf(await evergreen(post))).details).toEqual(details);
    expect((await errorOf(await scheduleCall(post, instant()))).details).toEqual(details);
  });
});

it('leaves a file that nobody marked to the check before the publish', async () => {
  const media = await insertMedia('ready');
  const ask = await withDraft((post) => scheduleCall(post, instant()))(media);
  await store.delete((await rowOf(media)).storage_key);
  expect((await ask()).status).toBe(200);
  expect((await rowOf(media)).damaged_at).toBeNull();
});
