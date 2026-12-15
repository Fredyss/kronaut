import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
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
  workspaceId,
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

describe('making a link while an edit removes the post’s destinations', () => {
  it('waits for the edit and then refuses the link with no_destinations', async () => {
    const post = await create(ownerAuth, draft());
    const postId = decodePublicId('post', post.id) ?? '';
    let finished = false;
    let response: Response | undefined;
    let making: Promise<void> = Promise.resolve();
    await owner.withActor(CLI, async (trx) => {
      await trx
        .selectFrom('posts')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .where('id', '=', postId)
        .forNoKeyUpdate()
        .execute();
      const removed = await trx
        .deleteFrom('post_destinations')
        .where('workspace_id', '=', workspaceId)
        .where('post_id', '=', postId)
        .executeTakeFirst();
      expect(removed.numDeletedRows).toBe(1n);
      making = call('POST', 'review-links', ownerAuth, {
        postIds: [post.id],
        inviteeEmail: 'race@outside.test',
        canDecide: false,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      }).then((answer) => {
        finished = true;
        response = answer;
      });
      while (!finished) {
        const { rows } = await owner.withActor(CLI, (other) =>
          sql`select 1 from pg_locks where not granted`.execute(other),
        );
        if (rows.length > 0) break;
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    });
    await making;
    if (response === undefined) throw new Error('the link request never answered');
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.postIds', code: 'no_destinations' },
    ]);
  });
});
