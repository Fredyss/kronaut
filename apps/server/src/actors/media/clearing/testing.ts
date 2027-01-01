import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { storageKey } from '@kronaut/media';
import { type RawBuilder, sql } from 'kysely';
import { expect } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  create,
  db,
  doc,
  insertAccount,
  owner,
  ownerAuth,
  publishNow,
  scheduled,
  startPosts,
  store,
  VIDEO_PROVIDER,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import type { FixtureUrls } from '../../../steps/publish/testing.ts';

interface File {
  readonly key: string;
  readonly bytes: Buffer;
  readonly sha256: Buffer;
}

export interface Video extends File {
  readonly id: string;
  readonly mediaId: string;
  readonly thumbnail: File;
}

const VIDEO_APP = randomUUID();

// Two channels of a network that takes videos.
export let channels: readonly [string, string];

export async function query<T>(statement: RawBuilder<T>): Promise<readonly T[]> {
  return (await owner.withActor(CLI, (trx) => statement.execute(trx))).rows;
}

// The database sets these times itself, so its triggers are off for this one transaction.
export async function moveTimes(...statements: readonly RawBuilder<unknown>[]): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    for (const statement of statements) await statement.execute(trx);
  });
}

export async function startClearing(test: FixtureUrls): Promise<void> {
  await startPosts(test);
  await query(sql`insert into instance_state (instance_id) values (${randomUUID()})`);
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
  await query(sql`insert into provider_apps (id, provider, client_id)
                  values (${VIDEO_APP}, ${VIDEO_PROVIDER}, 'fake-video-client')`);
  channels = [await channel('Video A'), await channel('Video B')];
}

export async function channel(label: string, ws: string = workspaceId): Promise<string> {
  const accountId = await insertAccount(label, ws, VIDEO_PROVIDER);
  const id = decodePublicId('socialAccount', accountId);
  await query(sql`update social_accounts set provider_app_id = ${VIDEO_APP} where id = ${id}`);
  return accountId;
}

async function put(ws: string): Promise<File> {
  const bytes = randomBytes(64);
  const sha256 = createHash('sha256').update(bytes).digest();
  const key = storageKey(ws, sha256);
  await store.put(key, bytes, sha256);
  return { key, bytes, sha256 };
}

async function insertVideo(trx: TenantDb, ws: string, file: File): Promise<string> {
  const { id } = await trx
    .insertInto('media_assets')
    .values({
      ...{ workspace_id: ws, kind: 'video', state: 'ready', storage_key: file.key },
      ...{ sha256: file.sha256, mime: 'video/mp4', bytes: String(file.bytes.byteLength) },
      ...{ width: 1080, height: 1920, duration_ms: 6000 },
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  return id;
}

export async function video(ws: string = workspaceId): Promise<Video> {
  const [file, thumbnail] = [await put(ws), await put(ws)];
  const id = await db.withTenant(ws, CLI, async (trx) => {
    const asset = await insertVideo(trx, ws, file);
    await trx
      .insertInto('media_renditions')
      .values({
        ...{ workspace_id: ws, media_asset_id: asset, purpose: 'thumb_768' },
        ...{ transform_hash: POSTER_TRANSFORM, mime: 'image/webp', storage_key: thumbnail.key },
        ...{ sha256: thumbnail.sha256, bytes: String(thumbnail.bytes.byteLength) },
      })
      .execute();
    return asset;
  });
  return { id, mediaId: encodePublicId('media', id), ...file, thumbnail };
}

export function item(...videos: readonly Video[]) {
  return { doc: doc('S videom'), media: videos.map(({ mediaId }) => ({ mediaId })) };
}

// A draft on the first channel that takes videos, or whatever else the test asks for.
export function draftWith(videos: readonly Video[], body: object = {}): Promise<PostDto> {
  const destinations = [{ accountId: channels[0], publishType: 'post' }];
  return create(ownerAuth, { items: [item(...videos)], destinations, ...body });
}

const media = { signedUrl: () => Promise.resolve('https://media.example.test/video') };

// Publishes one part of each channel, as the jobs of a scheduled post would.
export async function publishPart(post: PostDto, only?: number): Promise<void> {
  const some = only === undefined ? post.destinations : post.destinations.slice(only, only + 1);
  for (const { id } of some) {
    await publishNow(decodePublicId('destination', id) ?? '', { media });
  }
}

export async function sent(...videos: readonly Video[]): Promise<PostDto> {
  const post = await scheduled(await draftWith(videos));
  await publishPart(post);
  const response = await call('GET', `posts/${post.id}`, ownerAuth);
  const after = (await response.json()) as PostDto;
  expect(after.destinations.map(({ state }) => state)).toEqual(['published']);
  return after;
}
