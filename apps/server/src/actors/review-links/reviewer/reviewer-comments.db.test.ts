import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  create,
  draft,
  errorOf,
  insertGrant,
  owner,
  ownerAuth,
  ownerId,
  requested,
  startPosts,
  stopPosts,
} from '../../../flow/posts/testing.ts';
import type { CommentDto } from '../../../records/comments/comments.ts';
import {
  addMember,
  type Member,
  notificationsFor,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { asReviewer, linkIdOf, makeLink, opened, verified } from './testing.ts';

let test: TestDatabase;
let maker: Member;
let counter = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  maker = await addMember('commenter', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
});

function commentsPath(post: PostDto): string {
  return `posts/${post.id}/comments`;
}

async function reviewerSays(cookie: string, post: PostDto, body: object): Promise<Response> {
  return await asReviewer('POST', { cookie, path: commentsPath(post), body });
}

async function reviewerReads(cookie: string, post: PostDto): Promise<CommentDto[]> {
  const response = await asReviewer('GET', { cookie, path: commentsPath(post) });
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: CommentDto[] }).items;
}

async function memberReads(post: PostDto, auth = ownerAuth): Promise<CommentDto[]> {
  const response = await call('GET', commentsPath(post), auth);
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: CommentDto[] }).items;
}

async function linked(options: { canComment?: boolean } = {}) {
  counter += 1;
  const post = await requested(await create(ownerAuth, draft()));
  const email = `reader${counter}@outside.test`;
  const link = await makeLink(maker.auth, [post.id], {
    inviteeEmail: email,
    inviteeName: 'Jana Nováková',
    ...(options.canComment === undefined ? {} : { canComment: options.canComment }),
  });
  return { post, link, email, cookie: await opened(link.token) };
}

describe('a reviewer commenting', () => {
  it('writes a comment with the invitee’s name, unverified until the code is checked', async () => {
    const { post, cookie, link } = await linked();
    const response = await reviewerSays(cookie, post, { body: '  Please shorten the intro.  ' });
    expect(response.status).toBe(201);
    const comment = (await response.json()) as CommentDto;
    expect(comment).toMatchObject({
      body: 'Please shorten the intro.',
      postId: post.id,
      parentId: null,
      verified: false,
      author: { kind: 'reviewer', name: 'Jana Nováková', userId: null, reviewLinkId: link.id },
    });
    const audit = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['actor_kind', 'actor_id', 'surface'])
        .where('action', '=', 'comment.created')
        .where('actor_id', '=', linkIdOf(link))
        .execute(),
    );
    expect(audit).toEqual([
      { actor_kind: 'reviewer', actor_id: linkIdOf(link), surface: 'public_link' },
    ]);
  });

  it('marks a comment from a verified session', async () => {
    const { post, link, email } = await linked();
    const cookie = await verified(link, email);
    const response = await reviewerSays(cookie, post, { body: 'Looks good.' });
    expect(((await response.json()) as CommentDto).verified).toBe(true);
  });

  it('refuses a link without comments and a post outside the set', async () => {
    const quiet = await linked({ canComment: false });
    const refused = await reviewerSays(quiet.cookie, quiet.post, { body: 'Hi' });
    expect((await errorOf(refused)).details).toEqual([
      { path: 'authorization', code: 'not_commenter' },
    ]);
    expect(await reviewerReads(quiet.cookie, quiet.post)).toEqual([]);
    const outside = await create(ownerAuth, draft());
    const elsewhere = await reviewerSays(quiet.cookie, outside, { body: 'Hi' });
    expect((await errorOf(elsewhere)).details).toEqual([
      { path: 'authorization', code: 'not_in_review_set' },
    ]);
  });

  it('REV-01 shows members’ comments and its own, never another link’s or a member’s id', async () => {
    const first = await linked();
    const second = await makeLink(maker.auth, [first.post.id], {
      inviteeEmail: `second${counter}@outside.test`,
    });
    const secondCookie = await opened(second.token);
    expect((await reviewerSays(secondCookie, first.post, { body: 'From B' })).status).toBe(201);
    const member = await call('POST', commentsPath(first.post), ownerAuth, { body: 'From us' });
    expect(member.status).toBe(201);
    expect((await reviewerSays(first.cookie, first.post, { body: 'From A' })).status).toBe(201);
    const seen = await reviewerReads(first.cookie, first.post);
    expect(seen.map((c) => c.body)).toEqual(['From us', 'From A']);
    expect(seen.map((c) => c.author.userId)).toEqual([null, null]);
    const all = await memberReads(first.post);
    expect(all.map((c) => c.body)).toEqual(['From B', 'From us', 'From A']);
  });

  it('shows a member’s reply to another link’s comment without the comment it answers', async () => {
    const first = await linked();
    const second = await makeLink(maker.auth, [first.post.id], {
      inviteeEmail: `parent${counter}@outside.test`,
    });
    const secondCookie = await opened(second.token);
    const theirs = (await (
      await reviewerSays(secondCookie, first.post, { body: 'From B' })
    ).json()) as CommentDto;
    const answer = { body: 'Answer to B', parentId: theirs.id };
    expect((await call('POST', commentsPath(first.post), ownerAuth, answer)).status).toBe(201);

    const [reply] = await reviewerReads(first.cookie, first.post);
    expect(reply).toMatchObject({ body: 'Answer to B', parentId: null });
    const own = await reviewerReads(secondCookie, first.post);
    expect(own.map((c) => c.parentId)).toEqual([null, theirs.id]);
    expect((await memberReads(first.post)).at(-1)?.parentId).toBe(theirs.id);
  });

  it('answers only a comment it can see, on the same post', async () => {
    const first = await linked();
    const second = await makeLink(maker.auth, [first.post.id], {
      inviteeEmail: `other${counter}@outside.test`,
    });
    const hidden = (await (
      await reviewerSays(await opened(second.token), first.post, { body: 'B' })
    ).json()) as CommentDto;
    const refused = await reviewerSays(first.cookie, first.post, {
      body: 'reply',
      parentId: hidden.id,
    });
    expect((await errorOf(refused)).details).toEqual([
      { path: 'body.parentId', code: 'not_found' },
    ]);
    const mine = (await (
      await reviewerSays(first.cookie, first.post, { body: 'A' })
    ).json()) as CommentDto;
    const reply = await reviewerSays(first.cookie, first.post, { body: 'A2', parentId: mine.id });
    expect(((await reply.json()) as CommentDto).parentId).toBe(mine.id);
  });

  it('notifies the requester and the link’s creator', async () => {
    const { post, cookie } = await linked();
    expect((await reviewerSays(cookie, post, { body: 'Ping' })).status).toBe(201);
    expect(await notificationsFor(maker.id, 'review_link.commented', post)).toHaveLength(1);
    expect(await notificationsFor(ownerId, 'review_link.commented', post)).toHaveLength(1);
  });
});

describe('a flood of reviewer comments', () => {
  it('allows 30 comments an hour per link, across sessions and parallel requests', async () => {
    const { post, link } = await linked();
    const sessions = [await opened(link.token), await opened(link.token), await opened(link.token)];
    const responses = await Promise.all(
      Array.from({ length: 31 }, (_, i) =>
        reviewerSays(sessions[i % 3] ?? '', post, { body: `Note ${i}` }),
      ),
    );
    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([...Array.from({ length: 30 }, () => 201), 429]);
    const refused = responses.find((r) => r.status === 429);
    expect(Number(refused?.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await notificationsFor(maker.id, 'review_link.commented', post)).toHaveLength(30);
  });
});

describe('members and keys reading comments', () => {
  it('shows a reviewer’s name and never the address to an API key', async () => {
    const { post, cookie } = await linked();
    expect((await reviewerSays(cookie, post, { body: 'Client note' })).status).toBe(201);
    const key = await insertGrant({ scopes: ['posts:read', 'comments:read'] });
    const response = await call('GET', commentsPath(post), key);
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain('Jana Nováková');
    expect(text).not.toContain('@outside.test');
  });
});

describe('a reviewer paging comments', () => {
  it('answers 400 invalid_cursor for another link’s comment, another post’s comment and an unknown id', async () => {
    const mine = await linked();
    const theirs = await linked();
    const other = await reviewerSays(theirs.cookie, theirs.post, { body: 'Theirs' });
    const elsewhere = (await other.json()) as CommentDto;
    const sharedResponse = await call('POST', commentsPath(mine.post), maker.auth, {
      body: 'Member',
    });
    const shared = (await sharedResponse.json()) as CommentDto;
    const linkB = await makeLink(maker.auth, [mine.post.id], {
      inviteeEmail: 'second@outside.test',
    });
    const bCookie = await opened(linkB.token);
    const bSays = await reviewerSays(bCookie, mine.post, { body: 'From link B' });
    const fromB = (await bSays.json()) as CommentDto;
    const missing = encodePublicId('comment', randomUUID());
    for (const cursor of [elsewhere.id, fromB.id, missing]) {
      const response = await asReviewer('GET', {
        cookie: mine.cookie,
        path: `${commentsPath(mine.post)}?cursor=${cursor}`,
      });
      expect(response.status).toBe(400);
      expect((await errorOf(response)).details).toEqual([
        { path: 'query.cursor', code: 'invalid_cursor' },
      ]);
    }
    const allowed = await asReviewer('GET', {
      cookie: mine.cookie,
      path: `${commentsPath(mine.post)}?cursor=${shared.id}`,
    });
    expect(allowed.status).toBe(200);
  });
});
