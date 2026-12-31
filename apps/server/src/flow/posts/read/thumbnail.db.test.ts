import { randomBytes } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import {
  type Auth,
  accountA,
  CLI,
  call,
  create,
  createUser,
  doc,
  insertGrant,
  insertMedia,
  login,
  owner,
  ownerAuth,
  readyMedia,
  startPosts,
  stopPosts,
  workspaceId,
} from '../testing.ts';
import type { PostSummaryDto } from './dto.ts';
import { thumbnailTtl } from './thumbnail.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const key = () => randomBytes(32).toString('hex');

async function insertVideo(poster: string | null): Promise<string> {
  return await owner.withActor(CLI, async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'video',
        state: 'ready',
        storage_key: key(),
        sha256: randomBytes(32),
        mime: 'video/mp4',
        bytes: '10',
        duration_ms: 6000,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    if (poster !== null) {
      await trx
        .insertInto('media_renditions')
        .values({
          workspace_id: workspaceId,
          media_asset_id: id,
          purpose: 'thumb_768',
          transform_hash: POSTER_TRANSFORM,
          storage_key: poster,
          sha256: randomBytes(32),
          mime: 'image/jpeg',
          bytes: '3',
        })
        .execute();
    }
    return encodePublicId('media', id);
  });
}

function withMedia(...mediaIds: string[]) {
  return create(ownerAuth, {
    items: [{ doc: doc('S fotkou'), media: mediaIds.map((mediaId) => ({ mediaId })) }],
    destinations: [{ accountId: accountA, publishType: 'post' }],
  });
}

async function thumbnailOf(postId: string, auth: Auth = ownerAuth) {
  const response = await call('GET', 'posts?unscheduled=true&limit=100', auth);
  expect(response.status).toBe(200);
  const { items } = (await response.json()) as { items: PostSummaryDto[] };
  const post = items.find((item) => item.id === postId);
  if (post === undefined) throw new Error('the post is not listed');
  return post.thumbnail;
}

async function restrictedViewer(): Promise<Auth> {
  const userId = await createUser('restricted');
  const member = { workspace_id: workspaceId, user_id: userId };
  await owner.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values({ ...member, role: 'viewer', resource_scope: 'restricted' })
      .execute();
    await trx
      .insertInto('access_scopes')
      .values({ ...member, social_account_id: decodePublicId('socialAccount', accountA) ?? '' })
      .execute();
  });
  return await login('restricted');
}

describe('the thumbnail in posts.list', () => {
  it('signs the first image of the post', async () => {
    const video = await insertVideo(key());
    const post = await withMedia(readyMedia, video);
    const thumbnail = await thumbnailOf(post.id);
    expect(thumbnail).toMatchObject({ kind: 'image', durationMs: null });
    expect(thumbnail?.url).toMatch(/^https:\/\/media\.example\.test\//);
  });

  it("signs a video's poster, never the video, and gives its length", async () => {
    const poster = key();
    const post = await withMedia(await insertVideo(poster));
    const thumbnail = await thumbnailOf(post.id);
    expect(thumbnail).toMatchObject({ kind: 'video', durationMs: 6000, original: 'stored' });
    expect(thumbnail?.url).toContain(poster);
  });

  it("stays a cleared video's poster and says that the file is gone", async () => {
    const poster = key();
    const video = await insertVideo(poster);
    const post = await withMedia(video);
    await owner.withActor(CLI, (trx) =>
      sql`update media_assets set original_purged_at = now()
           where id = ${decodePublicId('media', video)}`.execute(trx),
    );
    const thumbnail = await thumbnailOf(post.id);
    expect(thumbnail).toMatchObject({ kind: 'video', original: 'cleared' });
    expect(thumbnail?.url).toContain(poster);
  });

  it('has no picture of an image whose file is damaged, and says so', async () => {
    const image = await insertMedia('ready');
    const post = await withMedia(image);
    await owner.withActor(CLI, (trx) =>
      sql`update media_assets set damaged_at = now()
           where id = ${decodePublicId('media', image)}`.execute(trx),
    );
    const thumbnail = await thumbnailOf(post.id);
    expect(thumbnail).toEqual({ kind: 'image', url: null, durationMs: null, original: 'damaged' });
  });

  it('is null without media and while a video has no poster', async () => {
    const plain = await withMedia();
    const video = await withMedia(await insertVideo(null));
    expect(await thumbnailOf(plain.id)).toBeNull();
    expect(await thumbnailOf(video.id)).toBeNull();
  });

  it('is null for a restricted member and for an API key, who still see the post', async () => {
    const post = await withMedia(readyMedia);
    expect(await thumbnailOf(post.id, await restrictedViewer())).toBeNull();
    const reader = await insertGrant({ scopes: ['posts:read', 'media:read'] });
    expect(await thumbnailOf(post.id, reader)).toBeNull();
  });
});

describe('thumbnailTtl', () => {
  it('ends every URL of a half hour at the same moment, 30 to 60 minutes ahead', () => {
    const ends = (at: string) => {
      const now = Temporal.Instant.from(at);
      return now.add({ seconds: thumbnailTtl(now) }).toString();
    };
    expect(ends('2026-10-01T10:00:00Z')).toBe('2026-10-01T11:00:00Z');
    expect(ends('2026-10-01T10:29:59Z')).toBe('2026-10-01T11:00:00Z');
    expect(ends('2026-10-01T10:30:00Z')).toBe('2026-10-01T11:30:00Z');
  });
});
