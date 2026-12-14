import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountB,
  CLI,
  call,
  create,
  draft,
  errorOf,
  owner,
  ownerAuth,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { linkIdOf, makeLink } from './reviewer/testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function clear(post: PostDto) {
  return call('PATCH', `posts/${post.id}`, ownerAuth, {
    expectedVersion: post.version,
    destinations: [],
  });
}

async function linked(): Promise<{ post: PostDto; link: Awaited<ReturnType<typeof makeLink>> }> {
  const post = await create(ownerAuth, draft());
  const link = await makeLink(ownerAuth, [post.id], { canDecide: false });
  return { post, link };
}

describe('removing every destination of a post in a review link', () => {
  it('is refused with in_review_link while the link is live', async () => {
    const { post } = await linked();
    const response = await clear(post);
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.destinations', code: 'in_review_link' },
    ]);
    const read = (await (await call('GET', `posts/${post.id}`, ownerAuth)).json()) as PostDto;
    expect(read.destinations).toHaveLength(1);
  });

  it('is allowed once the link is revoked', async () => {
    const { post, link } = await linked();
    expect((await call('POST', `review-links/${link.id}/revoke`, ownerAuth)).status).toBe(204);
    expect((await clear(post)).status).toBe(200);
  });

  it('is allowed once the link has expired', async () => {
    const { post, link } = await linked();
    const ended = await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('review_links')
        .set({ expires_at: new Date(Date.now() - 1000) })
        .where('id', '=', linkIdOf(link))
        .executeTakeFirst(),
    );
    expect(ended.numUpdatedRows).toBe(1n);
    expect((await clear(post)).status).toBe(200);
  });

  it('is not triggered by keeping another destination', async () => {
    const { post } = await linked();
    const response = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      destinations: [{ accountId: accountB, publishType: 'post' }],
    });
    expect(response.status).toBe(200);
  });
});
