import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { createLocalStore, storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { provisionTestWorkspace } from '../../base/http/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  CLI,
  call,
  create,
  db,
  doc,
  insertAccount,
  internal,
  owner,
  ownerAuth,
  ownerId,
  savedText,
  scheduled,
  sign,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import {
  assign,
  type BrandDto,
  internalBrand,
  newBrand,
  runDestination,
} from '../../steps/brands/testing.ts';
import { parseWebp } from '../media/sniff/sniff-webp.ts';
import { includes, JPEG_EXIF_SECRET, jpegFixture } from '../media/testing.ts';
import type { Sent } from './data-list.ts';
import { proposing } from './testing/fake-model.ts';
import {
  type AssistantInstance,
  answerOf,
  brief,
  detailOf,
  forgetRuns,
  instance,
  member,
  optIn,
  propose,
  rewrite,
  runs,
  startAssistant,
  type TestMember,
} from './testing/rig.ts';

const BIG = { width: 2048, height: 1024 };

let test: TestDatabase;
let mediaDir: string;
let server: AssistantInstance;
let restricted: TestMember;
let bakery: BrandDto;
let garage: BrandDto;
let mine: string;
let hidden: string;
let foreign: string;
let moved: string;
let loose: string;
let elsewhere: string;
let elsewhereChannel: string;

async function publish(text: string, channels: readonly string[]): Promise<PostDto> {
  const post = await scheduled(
    await create(ownerAuth, {
      title: `title ${text}`,
      items: [{ doc: doc(text) }],
      destinations: channels.map((accountId) => ({ accountId, publishType: 'post' })),
    }),
  );
  for (const { id } of post.destinations) await runDestination(id);
  return post;
}

async function queueAt(channel: string, time: string): Promise<void> {
  const put = await call('PUT', `channels/${channel}/queue`, ownerAuth, {
    timezone: 'Europe/Bratislava',
    slots: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, time })),
  });
  expect(put.status).toBe(200);
}

async function updatePost(post: PostDto, change: object): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx.updateTable('posts').set(change).where('id', '=', internal(post.id)).execute(),
  );
}

async function lengthen(post: PostDto, text: string): Promise<void> {
  const long = JSON.stringify(doc(text));
  await owner.withActor(CLI, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update post_revisions
      set snapshot = jsonb_set(snapshot, '{variants,0,items,0,doc}', ${long}::jsonb)
      where post_id = ${internal(post.id)}`.execute(trx);
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startAssistant(test);
  mediaDir = await mkdtemp(join(tmpdir(), 'assistant-'));
  bakery = await newBrand('Canary Bakery');
  garage = await newBrand('Canary Garage');
  mine = await insertAccount('Bakery channel');
  hidden = await insertAccount('Bakery hidden channel');
  foreign = await insertAccount('Garage channel');
  moved = await insertAccount('Moved channel');
  loose = await insertAccount('Loose channel');
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('brands')
      .set({
        website_url: 'https://www.bakery.example',
        approved_domains: ['menu.example'],
        default_language: 'sk',
      })
      .where('id', '=', internalBrand(bakery))
      .execute(),
  );
  for (const channel of [mine, hidden, moved]) await assign(channel, bakery);
  await assign(foreign, garage);
  await sign((await savedText('canary-own-signature')).id, mine);
  await sign((await savedText('canary-hidden-signature')).id, hidden);
  await sign((await savedText('canary-garage-signature')).id, foreign);
  await savedText('canary-unused-saved-text');

  await queueAt(hidden, '03:33');
  await queueAt(foreign, '04:44');
  elsewhere = await provisionTestWorkspace(db, ownerId, 'ws-elsewhere');
  await optIn(elsewhere);
  elsewhereChannel = await insertAccount('Elsewhere channel', elsewhere);

  await publish('canary-mine', [mine]);
  await publish('canary-hidden', [hidden]);
  await publish('canary-both', [mine, hidden]);
  await publish('canary-foreign', [foreign]);
  await publish('canary-two-brands', [mine, foreign]);
  await publish('canary-moved-bakery', [moved]);
  await updatePost(await publish('canary-deleted', [mine]), { deleted_at: new Date() });
  await create(ownerAuth, {
    items: [{ doc: doc('canary-draft') }],
    destinations: [{ accountId: mine, publishType: 'post' }],
  });
  const old = await publish('canary-old', [mine]);
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ published_at: sql<Date>`now() - interval '91 days'` })
      .where('post_id', '=', internal(old.id))
      .execute(),
  );
  await publish('canary-loose', [loose]);
  await publish('canary-loose-and-other', [loose, accountA]);
  await assign(moved, garage);
  restricted = await member('context-restricted', { onlyChannels: [mine] });
}, 60_000);

beforeEach(async () => {
  await forgetRuns();
  server = instance({ mediaDir });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
  await rm(mediaDir, { recursive: true, force: true });
});

function sent(): Sent {
  return JSON.parse(server.model.asked[0]?.prompt.input ?? 'null') as Sent;
}

function canaries(): string[] {
  const input = server.model.asked[0]?.prompt.input ?? '';
  return [...new Set(input.match(/canary[a-z -]*/gi) ?? [])].sort();
}

const OWN_BRAND = ['Canary Bakery', 'canary-own-signature'];

describe('AI-02: what a brief for a brand sends', () => {
  it('is the listed kinds, of that brand only', async () => {
    await answerOf(await propose(server, brief([mine], { brief: 'My\u200B brief' })));
    expect(canaries()).toEqual(
      [...OWN_BRAND, 'canary-both', 'canary-hidden', 'canary-mine', 'canary-moved-bakery'].sort(),
    );
    const { request, material } = sent();
    expect(request).toEqual({ brief: 'My brief', posts: 1 });
    expect(material.brand).toEqual({
      name: 'Canary Bakery',
      language: 'sk',
      website: 'https://www.bakery.example',
      approved_domains: ['menu.example'],
    });
    expect(material.channels).toMatchObject([
      { number: 1, name: 'Bakery channel', signature: 'canary-own-signature' },
    ]);
    expect(material.channels?.[0]?.text_limits[0]?.limits[0]).toHaveProperty('max');
    expect(material.free_times).toEqual([]);
    expect(material.images).toEqual([]);
    expect(material.recent_posts?.[0]).toBe('canary-moved-bakery');
  });

  it('leaves out for a restricted member every post they could not open', async () => {
    await answerOf(await propose(server, brief([mine]), { auth: restricted.auth }));
    expect(canaries()).toEqual([...OWN_BRAND, 'canary-mine'].sort());
  });

  it('follows the brand a post was scheduled for, not the brand of its channel today', async () => {
    await answerOf(await propose(server, brief([moved])));
    expect(canaries()).toEqual(['Canary Garage', 'canary-foreign'].sort());
  });

  it('holds no id, person or link to a file', async () => {
    await answerOf(await propose(server, brief([mine, hidden])));
    const input = server.model.asked[0]?.prompt.input ?? '';
    for (const id of [mine, hidden, bakery.id, workspaceId, internalBrand(bakery)]) {
      expect(input).not.toContain(id);
    }
    expect(input).not.toMatch(/example\.test|title canary|[0-9a-f]{8}-[0-9a-f]{4}-/);
    expect(JSON.stringify(server.model.asked[0]?.prompt.schema)).not.toMatch(/canary|bakery/i);
  });
});

describe('what a brief without a brand sends', () => {
  it('is only posts that can not belong to a brand', async () => {
    await answerOf(await propose(server, brief([loose])));
    expect(canaries()).toEqual(['canary-loose']);
    expect(sent().material).not.toHaveProperty('brand');
  });

  it('still leaves out a branded post after its channel lost the brand', async () => {
    await assign(moved, null);
    try {
      await answerOf(await propose(server, brief([moved])));
      expect(canaries()).toEqual([]);
    } finally {
      await assign(moved, garage);
    }
  });
});

describe('AI-02: another workspace', () => {
  it('sends nothing of this one', async () => {
    const body = brief([elsewhereChannel]);
    await answerOf(await propose(server, body, { workspace: elsewhere }));
    expect(canaries()).toEqual([]);
    expect(sent().material).toMatchObject({ free_times: [], recent_posts: [] });
    expect(sent().material.channels).toHaveLength(1);
  });

  it('can not name a channel or an image of this one', async () => {
    const asked = async (body: object, workspace?: string) =>
      detailOf(await propose(server, body, workspace === undefined ? {} : { workspace }));
    const unknown = [422, 'body.channelIds.0', 'not_found'];
    expect(await asked(brief([loose]), elsewhere)).toEqual(unknown);
    expect(await asked(brief([elsewhereChannel]))).toEqual(unknown);
    const withImage = brief([elsewhereChannel], { mediaIds: [await image()] });
    expect(await asked(withImage, elsewhere)).toEqual([422, 'body.mediaIds.0', 'not_found']);
    expect(await runs()).toEqual([]);
  });
});

describe('recent posts', () => {
  it('are the newest ten, each cut, and the oldest give way when the prompt is too long', async () => {
    const brand = await newBrand('Long');
    const channel = await insertAccount('Long channel');
    await assign(channel, brand);
    for (let index = 0; index < 11; index += 1) {
      const post = await publish(`${index} first`, [channel]);
      await lengthen(post, `${index} ${'\u0800'.repeat(1_600)}`);
    }
    const starts = () => sent().material.recent_posts?.map((text) => Number.parseInt(text, 10));
    await answerOf(await propose(server, brief([channel])));
    expect(starts()).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(sent().material.recent_posts?.map(({ length }) => length)).toEqual(
      Array.from({ length: 10 }, () => 1_500),
    );
    await sign((await savedText('\u0800'.repeat(900))).id, channel);
    server = instance();
    const long = brief([channel], { brief: '\u0800'.repeat(4_000) });
    await answerOf(await propose(server, long));
    expect(starts()).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2]);
  }, 30_000);
});

describe('what a rewrite sends', () => {
  it('is the text, the brand and the one channel', async () => {
    server.model.reply = () => ({ answer: { text: 'ok' }, cost: 'nothing', cause: '' });
    const body = { text: 'My\u202E text', writtenForChannelIds: [hidden], channelId: mine };
    await answerOf(await rewrite(server, body));
    expect(canaries()).toEqual(OWN_BRAND.sort());
    expect(Object.keys(sent().material).sort()).toEqual(['brand', 'channels', 'rewrite_text']);
    expect(sent().material.rewrite_text).toBe('My text');
    expect(sent().material.channels).toHaveLength(1);
  });
});

describe('free times', () => {
  it('are numbered, soonest first, and come back as the time itself', async () => {
    await queueAt(loose, '09:00');
    server.model.reply = proposing({ time: 2 });
    const answer = await answerOf(await propose(server, brief([loose, accountA])));
    const times = sent().material.free_times ?? [];
    expect(times).toHaveLength(30);
    expect(times[1]).toMatchObject({ number: 2, channels: [1] });
    expect(times[1]?.at).toMatch(/T09:00\+0[12]:00\[Europe\/Bratislava\]$/);
    const at = new Date((times[1]?.at ?? '').replace(/\[.*/, '')).getTime();
    const suggested = answer.status === 'proposed' ? answer.proposals[0]?.suggestedAt : null;
    expect(new Date(suggested ?? 0).getTime()).toBe(at);
  });
});

async function image(broken = false) {
  const original = broken ? Buffer.from('not an image') : jpegFixture({ ...BIG, exif: true });
  const sha256 = randomBytes(32);
  const key = storageKey(workspaceId, sha256, 'jpg');
  await createLocalStore(mediaDir).put(key, original);
  const { id } = await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'image',
        state: 'ready',
        storage_key: key,
        sha256,
        mime: 'image/jpeg',
        bytes: String(original.length),
        original_name: 'canary-file-name.jpg',
        alt_text: 'canary-stored-alt',
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return encodePublicId('media', id);
}

describe('images', () => {
  it('go out small and without metadata, and their alt text names the right one', async () => {
    const [first, second] = [await image(), await image()];
    server.model.reply = proposing({ alt_texts: [{ image: 2, alt_text: 'A red wall' }] });
    const body = brief([loose], { mediaIds: [first, second] });
    const answer = await answerOf(await propose(server, body));
    expect(answer).toMatchObject({
      proposals: [{ altTexts: [{ mediaId: second, altText: 'A red wall' }] }],
    });
    const images = server.model.asked[0]?.images ?? [];
    expect(images).toHaveLength(2);
    for (const sent of images) {
      expect(parseWebp(sent)).toMatchObject({ width: 1024, height: 512 });
      expect(includes(sent, JPEG_EXIF_SECRET)).toBe(false);
    }
    expect(server.model.asked[0]?.prompt).toMatchObject({ images: 2 });
    expect(canaries()).toEqual(['canary-loose']);
  });

  it('end the call at no cost when one can not be read', async () => {
    const body = brief([loose], { mediaIds: [await image(true)] });
    expect(await answerOf(await propose(server, body))).toEqual({
      status: 'failed',
      reason: 'image',
    });
    expect(server.model.asked).toEqual([]);
    expect(await runs()).toMatchObject([{ state: 'failed', cost_micro_usd: '0' }]);
  });

  it('are not opened by a request that the cap refuses', async () => {
    server = instance({ mediaDir, monthlyCapUsd: 0 });
    const body = brief([loose], { mediaIds: [await image(true)] });
    expect(await detailOf(await propose(server, body))).toEqual([422, 'workspace', 'cap_reached']);
  });

  it('are not opened by a request over a limit', async () => {
    server.model.reply = () => ({ reason: 'busy', cost: 'nothing', cause: '' });
    for (let asked = 0; asked < 30; asked += 1) await propose(server, brief([loose]));
    const body = brief([loose], { mediaIds: [await image(true)] });
    expect((await propose(server, body)).status).toBe(429);
  });
});

it('keeps the channel ids it was asked with', async () => {
  server.model.reply = proposing({ channel_texts: [{ channel: 2, text: 'Own' }] });
  const answer = await answerOf(await propose(server, brief([mine, hidden])));
  expect(answer).toMatchObject({ proposals: [{ channelTexts: [{ channelId: hidden }] }] });
  expect(decodePublicId('socialAccount', hidden)).not.toBeNull();
});
