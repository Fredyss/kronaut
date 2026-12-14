import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountB,
  call,
  create,
  draft,
  errorOf,
  grantAuth,
  insertGrant,
  ownerAuth,
  startPosts,
  stopPosts,
  viewerAuth,
} from '../../flow/posts/testing.ts';
import type { CommentDto } from './comments.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function path(post: PostDto): string {
  return `posts/${post.id}/comments`;
}

async function commented(post: PostDto, body: object, auth = ownerAuth): Promise<CommentDto> {
  const response = await call('POST', path(post), auth, body);
  expect(response.status).toBe(201);
  return (await response.json()) as CommentDto;
}

describe('comments on a post', () => {
  it('writes and lists a member’s comment in NFC, oldest first, with replies', async () => {
    const post = await create(ownerAuth, draft());
    const first = await commented(post, { body: 'Café copy' });
    expect(first).toMatchObject({
      body: 'Café copy',
      postVersion: post.version,
      author: { kind: 'member', reviewLinkId: null },
      verified: null,
    });
    expect(first.author.userId).toMatch(/^usr_/);
    const reply = await commented(post, { body: 'Fixed', parentId: first.id });
    const response = await call('GET', path(post), viewerAuth);
    const { items } = (await response.json()) as { items: CommentDto[] };
    expect(items.map((c) => [c.id, c.parentId])).toEqual([
      [first.id, null],
      [reply.id, first.id],
    ]);
  });

  it('measures the body after NFC, so a body that grows past 5000 is refused as invalid, not a 500', async () => {
    const post = await create(ownerAuth, draft());
    const grown = await call('POST', path(post), ownerAuth, { body: '\u0958'.repeat(5000) });
    expect(grown.status).toBe(400);
    expect((await errorOf(grown)).details).toEqual([{ path: 'body.body', code: 'too_big' }]);
  });

  it('pages the list with a cursor', async () => {
    const post = await create(ownerAuth, draft());
    const written = [];
    for (const body of ['one', 'two', 'three']) written.push(await commented(post, { body }));
    const first = await call('GET', `${path(post)}?limit=2`, ownerAuth);
    const page = (await first.json()) as { items: CommentDto[]; nextCursor: string | null };
    expect(page.items.map((c) => c.body)).toEqual(['one', 'two']);
    expect(page.nextCursor).toBe(written[1]?.id);
    const next = await call('GET', `${path(post)}?limit=2&cursor=${page.nextCursor}`, ownerAuth);
    const rest = (await next.json()) as { items: CommentDto[]; nextCursor: string | null };
    expect(rest.items.map((c) => c.body)).toEqual(['three']);
    expect(rest.nextCursor).toBeNull();
  });

  it('answers 400 invalid_cursor for a well-formed cursor that names no comment of this post', async () => {
    const post = await create(ownerAuth, draft());
    await commented(post, { body: 'here' });
    const elsewhere = await commented(await create(ownerAuth, draft(accountB)), { body: 'B' });
    const missing = encodePublicId('comment', randomUUID());
    for (const cursor of [elsewhere.id, missing]) {
      const response = await call('GET', `${path(post)}?cursor=${cursor}`, ownerAuth);
      expect(response.status).toBe(400);
      expect((await errorOf(response)).details).toEqual([
        { path: 'query.cursor', code: 'invalid_cursor' },
      ]);
    }
  });

  it('writes a key’s comment under the key’s name and needs comments:write', async () => {
    const post = await create(ownerAuth, draft());
    const refused = await call('POST', path(post), grantAuth, { body: 'Hi' });
    expect((await errorOf(refused)).details).toEqual([
      { path: 'authorization', code: 'scope_missing' },
    ]);
    const key = await insertGrant({ scopes: ['posts:read', 'comments:write'] });
    expect((await commented(post, { body: 'Agent note' }, key)).author.kind).toBe('key');
  });

  it('refuses a viewer’s comment, a reply from another post and a deleted post', async () => {
    const post = await create(ownerAuth, draft());
    const viewer = await call('POST', path(post), viewerAuth, { body: 'Hi' });
    expect(viewer.status).toBe(403);
    const elsewhere = await commented(await create(ownerAuth, draft(accountB)), { body: 'B' });
    const crossed = await call('POST', path(post), ownerAuth, {
      body: 'x',
      parentId: elsewhere.id,
    });
    expect((await errorOf(crossed)).details).toEqual([
      { path: 'body.parentId', code: 'not_found' },
    ]);
    expect((await call('DELETE', `posts/${post.id}`, ownerAuth)).status).toBe(204);
    expect((await call('GET', path(post), ownerAuth)).status).toBe(404);
  });
});
