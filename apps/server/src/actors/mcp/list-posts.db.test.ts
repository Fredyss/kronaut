import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  call,
  create,
  draft,
  errorOf,
  insertGrant,
  ownerAuth,
  scheduled,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { callTool, codeOf, detailsOf, foreignPost } from './testing.ts';

interface Tag {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

interface Item {
  readonly id: string;
  readonly title: string | null;
  readonly excerpt: string;
  readonly tags: readonly Tag[];
}

interface ListBody {
  readonly items: readonly Item[];
  readonly truncated: boolean;
}

let test: TestDatabase;
let reader: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  reader = await insertGrant({ scopes: ['posts:read'] });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function text(value: string) {
  return { untrusted: true, source: 'post', text: value };
}

function wrapped({ items, truncated }: ListBody) {
  return {
    items: items.map((item) => ({
      ...item,
      title: item.title === null ? null : text(item.title),
      excerpt: text(item.excerpt),
      tags: item.tags.map((tag) => ({ ...tag, name: text(tag.name) })),
    })),
    truncated,
  };
}

async function rest(query: Record<string, string>): Promise<Response> {
  return await call('GET', `posts?${new URLSearchParams(query).toString()}`, reader);
}

async function tagged(post: PostDto, name: string): Promise<Tag> {
  const created = await call('POST', 'tags', ownerAuth, { name, color: 'teal' });
  expect(created.status).toBe(201);
  const tag = (await created.json()) as Tag;
  const attached = await call('PUT', `posts/${post.id}/tags`, ownerAuth, { tagIds: [tag.id] });
  expect(attached.status).toBe(200);
  return tag;
}

function hoursFromNow(hours: number): string {
  return Temporal.Now.instant().round({ smallestUnit: 'second' }).add({ hours }).toString();
}

describe('list_posts', () => {
  it('answers a range as GET /posts does, with titles, excerpts and tag names untrusted', async () => {
    const post = await create(ownerAuth, { ...draft(), title: 'Weekly plan' });
    const tag = await tagged(post, 'Launch');
    await scheduled(post);
    const query = { from: hoursFromNow(0), to: hoursFromNow(24) };

    const result = await callTool(reader, 'list_posts', { query });
    expect(result.isError).toBeUndefined();
    const response = await rest(query);
    expect(response.status).toBe(200);
    expect(result.structuredContent).toEqual(wrapped((await response.json()) as ListBody));

    const items = result.structuredContent.items as Record<string, unknown>[];
    const listed = items.find((item) => item.id === post.id);
    expect(listed?.title).toEqual(text('Weekly plan'));
    expect(listed?.excerpt).toEqual(text('Ahoj'));
    expect(listed?.tags).toEqual([{ id: tag.id, name: text('Launch'), color: 'teal' }]);
  });

  it('lists at most query.limit drafts, and keeps a missing title null', async () => {
    await create(ownerAuth, draft());
    const newest = await create(ownerAuth, draft());
    const result = await callTool(reader, 'list_posts', {
      query: { unscheduled: 'true', limit: '1' },
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.truncated).toBe(true);
    expect(result.structuredContent.items).toEqual([
      expect.objectContaining({ id: newest.id, title: null, excerpt: text('Ahoj') }),
    ]);
  });

  it('answers the route error for a range that is too large, or no query, as REST does', async () => {
    const tooLarge = { from: hoursFromNow(0), to: hoursFromNow(50 * 24) };
    for (const [args, query] of [
      [{ query: tooLarge }, tooLarge],
      [{ query: {} }, {}],
      [{}, {}],
    ] as const) {
      const result = await callTool(reader, 'list_posts', args);
      const response = await rest(query);
      expect(response.status).toBe(422);
      const restError = await errorOf(response);
      expect(codeOf(result)).toBe(restError.code);
      expect(detailsOf(result)).toEqual(restError.details);
    }
    const result = await callTool(reader, 'list_posts', { query: tooLarge });
    expect(codeOf(result)).toBe('unprocessable');
    expect(detailsOf(result)).toEqual([{ path: 'query.to', code: 'range_too_large' }]);
  });

  it("TEN-01: never lists another workspace's post", async () => {
    const own = await create(ownerAuth, draft());
    const { post } = await foreignPost();
    const result = await callTool(reader, 'list_posts', {
      query: { unscheduled: 'true', limit: '100' },
    });
    expect(result.isError).toBeUndefined();
    const items = result.structuredContent.items as { id: string }[];
    const ids = items.map((item) => item.id);
    expect(ids).toContain(own.id);
    expect(ids).not.toContain(post.id);
  });
});
