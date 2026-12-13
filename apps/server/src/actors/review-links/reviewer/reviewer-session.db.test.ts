import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  CLI,
  call,
  create,
  db,
  draft,
  errorOf,
  failMail,
  mailbox,
  owner,
  ownerAuth,
  ownerId,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import {
  asReviewer,
  auditActionsOf,
  lastCode,
  linkIdOf,
  type Made,
  makeLink,
  opened,
  openLink,
  verified,
  verifiedHoursAgo,
} from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function session(cookie: string) {
  const response = await asReviewer('GET', { cookie, path: 'session' });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

async function freshLink(extra: Parameters<typeof makeLink>[2] = {}): Promise<Made> {
  const post = await create(ownerAuth, draft());
  return await makeLink(ownerAuth, [post.id], extra);
}

describe('opening a review link', () => {
  it('emails the invitee the link and exchanges its token for a reviewer cookie', async () => {
    const made = await freshLink({ inviteeEmail: 'invite@outside.test', language: 'sk' });
    expect(made.invited).toBe(true);
    const invite = mailbox.filter((m) => m.to === 'invite@outside.test').at(-1);
    expect(invite?.text).toContain(`/review#${made.token}`);
    expect(invite?.subject).toContain('kontrolu');
    const cookie = await opened(made.token);
    const { status, body } = await session(cookie);
    expect(status).toBe(200);
    expect(body).toMatchObject({
      canDecide: true,
      verifiedUntil: null,
      locked: false,
      postIds: made.postIds,
      language: 'sk',
    });
    expect((await auditActionsOf(made)).at(-1)).toEqual({
      action: 'review_link.opened',
      actor_kind: 'reviewer',
      surface: 'public_link',
    });
  });

  it('REV-02 refuses an unknown, revoked or expired token, and ends a revoked link’s cookie', async () => {
    expect((await openLink('kro_rvw_nope')).status).toBe(401);
    const made = await freshLink();
    const cookie = await opened(made.token);
    expect((await call('POST', `review-links/${made.id}/revoke`, ownerAuth)).status).toBe(204);
    expect((await openLink(made.token)).status).toBe(401);
    expect((await session(cookie)).status).toBe(401);
    const ended = await freshLink();
    const endedCookie = await opened(ended.token);
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('review_links')
        .set({ expires_at: new Date(Date.now() - 1000) })
        .where('id', '=', linkIdOf(ended))
        .execute(),
    );
    expect((await openLink(ended.token)).status).toBe(401);
    expect((await session(endedCookie)).status).toBe(401);
  });

  it('AUTH-04 refuses a reviewer write from another origin', async () => {
    const cookie = await opened((await freshLink()).token);
    const response = await asReviewer('POST', {
      cookie,
      path: 'code',
      origin: 'https://evil.test',
    });
    expect(response.status).toBe(403);
  });

  it('REV-08 leaves a deleted post out of the set', async () => {
    const kept = await create(ownerAuth, draft());
    const gone = await create(ownerAuth, draft());
    const made = await makeLink(ownerAuth, [kept.id, gone.id]);
    expect((await call('DELETE', `posts/${gone.id}`, ownerAuth)).status).toBe(204);
    const { body } = await session(await opened(made.token));
    expect(body.postIds).toEqual([kept.id]);
  });

  it('keeps a member from writing a reviewer session', async () => {
    const made = await freshLink();
    const written = db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      trx
        .insertInto('review_sessions')
        .values({
          workspace_id: workspaceId,
          review_link_id: linkIdOf(made),
          token_hash: Buffer.alloc(32, 3),
          expires_at: new Date(Date.now() + 60_000),
        })
        .execute(),
    );
    await expect(written).rejects.toMatchObject({ code: 'KR006' });
  });
});

describe('the code to decide', () => {
  it('verifies a session for 12 hours with the emailed code', async () => {
    const made = await freshLink({ inviteeEmail: 'code@outside.test' });
    const cookie = await verified(made, 'code@outside.test');
    const { body } = await session(cookie);
    expect(typeof body.verifiedUntil).toBe('string');
    const actions = (await auditActionsOf(made)).map((row) => row.action);
    expect(actions).toEqual([
      'review_link.created',
      'review_link.opened',
      'review_link.code_issued',
      'review_link.code_sent',
      'review_link.verified',
    ]);
  });

  it('sends no code for a comment-only link and no second code within a minute', async () => {
    const quiet = await opened((await freshLink({ canDecide: false })).token);
    const refused = await asReviewer('POST', { cookie: quiet, path: 'code' });
    expect((await errorOf(refused)).details).toEqual([
      { path: 'authorization', code: 'not_approver' },
    ]);
    const cookie = await opened((await freshLink()).token);
    expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(204);
    const again = await asReviewer('POST', { cookie, path: 'code' });
    expect(again.status).toBe(429);
  });

  it('allows one code a minute per link, however often the link is opened', async () => {
    const made = await freshLink({ inviteeEmail: 'flood@outside.test' });
    const first = await opened(made.token);
    expect((await asReviewer('POST', { cookie: first, path: 'code' })).status).toBe(204);
    const second = await opened(made.token);
    expect((await asReviewer('POST', { cookie: second, path: 'code' })).status).toBe(429);
    let last = second;
    for (let i = 0; i < 10; i++) last = await opened(made.token);
    expect((await session(first)).status).toBe(401);
    expect((await asReviewer('POST', { cookie: last, path: 'code' })).status).toBe(429);
    const codes = mailbox.filter((m) => m.to === 'flood@outside.test' && /\b\d{6}\b/.test(m.text));
    expect(codes).toHaveLength(1);
  });

  it('keeps only the newest ten sessions of a link', async () => {
    const made = await freshLink();
    const cookies: string[] = [];
    for (let i = 0; i < 12; i++) cookies.push(await opened(made.token));
    const live = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('review_sessions')
        .select((eb) => eb.fn.countAll<number>().as('n'))
        .where('review_link_id', '=', linkIdOf(made))
        .executeTakeFirstOrThrow(),
    );
    expect(Number(live.n)).toBe(10);
    expect((await session(cookies[0] ?? '')).status).toBe(401);
    expect((await session(cookies[11] ?? '')).status).toBe(200);
  });

  it('REV-02 locks the link after five wrong codes, even for a session verified before', async () => {
    const made = await freshLink({ inviteeEmail: 'lock@outside.test' });
    const earlier = await opened(made.token);
    await verifiedHoursAgo(made, 1);
    const cookie = await opened(made.token);
    expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(204);
    const right = lastCode('lock@outside.test');
    const wrong = right === '000000' ? '111111' : '000000';
    const statuses: number[] = [];
    for (let i = 0; i < 5; i++) {
      const body = { code: wrong };
      statuses.push((await asReviewer('POST', { cookie, path: 'code/verify', body })).status);
    }
    expect(statuses).toEqual([422, 422, 422, 422, 403]);
    const late = await asReviewer('POST', { cookie, path: 'code/verify', body: { code: right } });
    expect((await errorOf(late)).details).toEqual([{ path: 'authorization', code: 'locked' }]);
    const { body } = await session(earlier);
    expect(body).toMatchObject({ locked: true, verifiedUntil: null });
    expect((await auditActionsOf(made)).map((row) => row.action)).toContain('review_link.locked');
  });

  it('keeps the wait after a code is used', async () => {
    const made = await freshLink({ inviteeEmail: 'used@outside.test' });
    await verified(made, 'used@outside.test');
    const cookie = await opened(made.token);
    expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(429);
  });

  it('refuses an expired code', async () => {
    const made = await freshLink({ inviteeEmail: 'late@outside.test' });
    const cookie = await opened(made.token);
    expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(204);
    const id = linkIdOf(made);
    const updated = await db.withTenant(workspaceId, { kind: 'reviewer', id }, (trx) =>
      trx
        .updateTable('review_sessions')
        .set({ otp_expires_at: new Date(Date.now() - 1000) })
        .where('review_link_id', '=', id)
        .where('otp_hash', 'is not', null)
        .executeTakeFirst(),
    );
    expect(Number(updated.numUpdatedRows)).toBe(1);
    const body = { code: lastCode('late@outside.test') };
    const response = await asReviewer('POST', { cookie, path: 'code/verify', body });
    expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'no_code' }]);
  });

  it('answers no_code without counting towards the lock when the session has no live code', async () => {
    const made = await freshLink({ inviteeEmail: 'switch@outside.test' });
    const asked = await opened(made.token);
    expect((await asReviewer('POST', { cookie: asked, path: 'code' })).status).toBe(204);
    const other = await opened(made.token);
    const code = lastCode('switch@outside.test');
    for (let i = 0; i < 6; i++) {
      const response = await asReviewer('POST', {
        cookie: other,
        path: 'code/verify',
        body: { code },
      });
      expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'no_code' }]);
    }
    expect((await session(asked)).body).toMatchObject({ locked: false });
    const ok = await asReviewer('POST', { cookie: asked, path: 'code/verify', body: { code } });
    expect(ok.status).toBe(204);
  });

  it('binds a code to the session it was sent for', async () => {
    const made = await freshLink({ inviteeEmail: 'bound@outside.test' });
    const asked = await opened(made.token);
    expect((await asReviewer('POST', { cookie: asked, path: 'code' })).status).toBe(204);
    const other = await opened(made.token);
    const id = linkIdOf(made);
    const copied = await db.withTenant(workspaceId, { kind: 'reviewer', id }, async (trx) => {
      const source = await trx
        .selectFrom('review_sessions')
        .select(['otp_hash', 'otp_expires_at'])
        .where('review_link_id', '=', id)
        .where('otp_hash', 'is not', null)
        .executeTakeFirstOrThrow();
      return await trx
        .updateTable('review_sessions')
        .set(source)
        .where('review_link_id', '=', id)
        .where('otp_hash', 'is', null)
        .executeTakeFirst();
    });
    expect(Number(copied.numUpdatedRows)).toBe(1);
    const body = { code: lastCode('bound@outside.test') };
    const response = await asReviewer('POST', { cookie: other, path: 'code/verify', body });
    expect((await errorOf(response)).details).toEqual([{ path: 'body.code', code: 'invalid' }]);
  });

  it('drops a code whose mail failed, audits it, and lets the reviewer ask again at once', async () => {
    const made = await freshLink({ inviteeEmail: 'bounce@outside.test' });
    const cookie = await opened(made.token);
    failMail(true);
    try {
      expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(503);
    } finally {
      failMail(false);
    }
    const id = linkIdOf(made);
    const pending = await db.withTenant(workspaceId, { kind: 'reviewer', id }, (trx) =>
      trx
        .selectFrom('review_sessions')
        .select('otp_hash')
        .where('review_link_id', '=', id)
        .where('otp_hash', 'is not', null)
        .execute(),
    );
    expect(pending).toEqual([]);
    expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(204);
    const actions = (await auditActionsOf(made)).map((row) => row.action);
    expect(actions.slice(-4)).toEqual([
      'review_link.code_issued',
      'review_link.code_unsent',
      'review_link.code_issued',
      'review_link.code_sent',
    ]);
  });
});

describe('the cookie', () => {
  it('names its workspace, so it opens nothing under another one', async () => {
    const cookie = await opened((await freshLink()).token);
    const forged = cookie.replace(/kro_rvs_[A-Za-z0-9_-]{22}/, `kro_rvs_${'A'.repeat(21)}Q`);
    expect(forged).not.toBe(cookie);
    expect((await session(forged)).status).toBe(401);
    expect((await session(cookie)).status).toBe(200);
  });

  it('keeps ten sessions when the link is opened many times at once', async () => {
    const made = await freshLink();
    const responses = await Promise.all(Array.from({ length: 15 }, () => openLink(made.token)));
    expect(responses.map((r) => r.status)).toEqual(Array.from({ length: 15 }, () => 204));
    const live = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('review_sessions')
        .select((eb) => eb.fn.countAll<number>().as('n'))
        .where('review_link_id', '=', linkIdOf(made))
        .executeTakeFirstOrThrow(),
    );
    expect(Number(live.n)).toBe(10);
  });
});
