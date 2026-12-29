import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BASE, createTestInstance, errorOf, loginAs, requestAs } from '../../base/http/testing.ts';
import {
  type Auth,
  accountA,
  accountB,
  CLI,
  call,
  create,
  createUser,
  db,
  draft,
  internal,
  login,
  owner,
  ownerAuth,
  ownerId,
  startPosts,
  stopPosts,
  viewerAuth,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import type { ReviewLinkDto } from './store.ts';

let test: TestDatabase;
let editorId: string;
let editorAuth: Auth;
let restrictedAuth: Auth;

type Made = ReviewLinkDto & { readonly token: string };

async function addMember(label: string, values: { role: string; can_approve?: boolean }) {
  const id = await createUser(label);
  const restricted = label.startsWith('restricted');
  await owner.withActor(CLI, async (trx) => {
    await trx
      .insertInto('memberships')
      .values({
        workspace_id: workspaceId,
        user_id: id,
        ...values,
        resource_scope: restricted ? 'restricted' : 'workspace',
      })
      .execute();
    if (restricted) {
      await trx
        .insertInto('access_scopes')
        .values({
          workspace_id: workspaceId,
          user_id: id,
          social_account_id: decodePublicId('socialAccount', accountB) ?? '',
        })
        .execute();
    }
  });
  return id;
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  editorId = await addMember('editor', { role: 'editor', can_approve: false });
  await addMember('restricted', { role: 'editor', can_approve: true });
  editorAuth = await login('editor');
  restrictedAuth = await login('restricted');
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function inDays(days: number): string {
  return Temporal.Now.instant()
    .add({ hours: 24 * days })
    .toString();
}

function linkBody(postIds: readonly string[], extra: object = {}) {
  return { postIds, inviteeEmail: 'client@outside.test', expiresAt: inDays(7), ...extra };
}

async function make(auth: Auth, body: object): Promise<Made> {
  const response = await call('POST', 'review-links', auth, body);
  expect(response.status).toBe(201);
  return (await response.json()) as Made;
}

async function refusal(auth: Auth, body: object) {
  const response = await call('POST', 'review-links', auth, body);
  return { status: response.status, error: await errorOf(response) };
}

function linkId(made: { readonly id: string }): string {
  return decodePublicId('reviewLink', made.id) ?? '';
}

async function listed(auth: Auth, query = ''): Promise<ReviewLinkDto[]> {
  const response = await call('GET', `review-links${query}`, auth);
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: ReviewLinkDto[] }).items;
}

describe('making a review link', () => {
  it('shows the token once and lists the link without it', async () => {
    const post = await create(ownerAuth, draft());
    const made = await make(
      ownerAuth,
      linkBody([post.id], { inviteeEmail: ' Client@Outside.test ' }),
    );
    expect(made.token).toMatch(/^kro_rvw_[A-Za-z0-9_-]{43}$/);
    expect(made).toMatchObject({
      postIds: [post.id],
      canComment: true,
      canDecide: false,
      status: 'active',
    });
    const row = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('review_links')
        .select(['invitee_email_normalized', 'created_by'])
        .where('id', '=', linkId(made))
        .executeTakeFirstOrThrow(),
    );
    expect(row).toEqual({ invitee_email_normalized: 'client@outside.test', created_by: ownerId });
    const items = await listed(ownerAuth, `?post=${post.id}`);
    expect(items.map((l) => l.id)).toEqual([made.id]);
    expect(items[0]).not.toHaveProperty('token');
  });

  it('lets an editor who cannot approve make a comment-only link, never a deciding one', async () => {
    const post = await create(ownerAuth, draft());
    await make(editorAuth, linkBody([post.id]));
    const deciding = await refusal(editorAuth, linkBody([post.id], { canDecide: true }));
    expect(deciding.status).toBe(403);
    expect(deciding.error.details).toEqual([{ path: 'authorization', code: 'not_approver' }]);
  });

  it('makes a deciding link for a member who may approve, only while mail works', async () => {
    const post = await create(ownerAuth, draft());
    expect((await make(ownerAuth, linkBody([post.id], { canDecide: true }))).canDecide).toBe(true);
    const quiet = createTestInstance({ db, mailer: null });
    const auth = await loginAs(quiet.app, 'owner');
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/review-links`;
    const body = linkBody([post.id], { canDecide: true });
    const response = await requestAs(quiet.app, auth, { method: 'POST', url, body });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.canDecide', code: 'mail_unavailable' },
    ]);
  });

  it('makes none for a member who may no longer once the request has waited', async () => {
    const post = await create(ownerAuth, draft());
    const role = (to: string) => (trx: TenantDb) =>
      trx.updateTable('memberships').set({ role: to }).where('user_id', '=', editorId).execute();
    try {
      const response = await whileHeld(owner, role('viewer'), () =>
        call('POST', 'review-links', editorAuth, linkBody([post.id])),
      );
      expect(response.status).toBe(403);
    } finally {
      await owner.withActor(CLI, role('editor'));
    }
    expect(await listed(ownerAuth, `?post=${post.id}`)).toEqual([]);
  });

  it('refuses a viewer, an API key, and a member out of reach of a post', async () => {
    const post = await create(ownerAuth, draft(accountA));
    expect((await refusal(viewerAuth, linkBody([post.id]))).status).toBe(403);
    const key = { bearer: 'kro_0000000000000000_none' };
    expect([401, 403]).toContain(
      (await call('POST', 'review-links', key, linkBody([post.id]))).status,
    );
    const outside = await refusal(restrictedAuth, linkBody([post.id]));
    expect(outside.error.details).toEqual([{ path: 'authorization', code: 'out_of_scope' }]);
  });

  it.each([
    [
      'a member as invitee',
      { inviteeEmail: ' OWNER@example.test' },
      'body.inviteeEmail',
      'is_member',
    ],
    ['an end date past now', { expiresAt: inDays(-1) }, 'body.expiresAt', 'in_past'],
    ['an end date past 90 days', { expiresAt: inDays(91) }, 'body.expiresAt', 'too_long'],
  ])('refuses %s', async (_label, extra, path, code) => {
    const post = await create(ownerAuth, draft());
    const refused = await refusal(ownerAuth, linkBody([post.id], extra));
    expect(refused.status).toBe(422);
    expect(refused.error.details).toEqual([{ path, code }]);
  });

  it('keeps one copy of a post named twice', async () => {
    const post = await create(ownerAuth, draft());
    expect((await make(ownerAuth, linkBody([post.id, post.id]))).postIds).toEqual([post.id]);
  });

  it('refuses a deciding link to a member whose sign-in is older than 12 hours', async () => {
    const staleId = await addMember('stale', { role: 'editor', can_approve: true });
    const stale = await login('stale');
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('sessions')
        .set({ reauthenticated_at: new Date(Date.now() - 13 * 3_600_000) })
        .where('user_id', '=', staleId)
        .execute(),
    );
    const post = await create(ownerAuth, draft());
    const refused = await refusal(stale, linkBody([post.id], { canDecide: true }));
    expect(refused.error.details).toEqual([{ path: 'authorization', code: 'reauth_required' }]);
    await make(stale, linkBody([post.id]));
  });

  it('measures the 90 days from the database clock, not the server clock', async () => {
    const ahead = createTestInstance({ db, clock: () => Temporal.Now.instant().add({ hours: 2 }) });
    const auth = await loginAs(ahead.app, 'owner');
    const post = await create(ownerAuth, draft());
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/review-links`;
    const body = linkBody([post.id], { expiresAt: inDays(90 + 1 / 24) });
    const response = await requestAs(ahead.app, auth, { method: 'POST', url, body });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.expiresAt', code: 'too_long' },
    ]);
  });

  it('refuses a deleted post', async () => {
    const post = await create(ownerAuth, draft());
    expect((await call('DELETE', `posts/${post.id}`, ownerAuth)).status).toBe(204);
    const refused = await refusal(ownerAuth, linkBody([post.id]));
    expect(refused.error.details).toEqual([{ path: 'body.postIds', code: 'not_found' }]);
  });

  it('refuses a post with no destination, whose reviewer notices would reach nobody', async () => {
    const post = await create(ownerAuth, { items: draft().items, destinations: [] });
    const refused = await refusal(ownerAuth, linkBody([post.id]));
    expect(refused.error.details).toEqual([{ path: 'body.postIds', code: 'no_destinations' }]);
  });
});

describe('the database behind a link', () => {
  it('REV-08 refuses a link made under another member, so one member cannot split votes', async () => {
    const made = db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      trx
        .insertInto('review_links')
        .values({
          workspace_id: workspaceId,
          token_hash: Buffer.alloc(32, 7),
          invitee_email: 'second@outside.test',
          invitee_email_normalized: 'second@outside.test',
          can_decide: true,
          expires_at: new Date(Date.now() + 86_400_000),
          created_by: editorId,
        })
        .execute(),
    );
    await expect(made).rejects.toMatchObject({ code: 'KR006' });
  });

  it('REV-08 never adds a post to a link after the transaction that made it', async () => {
    const post = await create(ownerAuth, draft());
    const later = await create(ownerAuth, draft());
    const made = await make(ownerAuth, linkBody([post.id]));
    const grown = db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      trx
        .insertInto('review_link_posts')
        .values({
          workspace_id: workspaceId,
          review_link_id: linkId(made),
          post_id: internal(later.id),
        })
        .execute(),
    );
    await expect(grown).rejects.toMatchObject({ code: 'KR005' });
  });
});

describe('listing and revoking', () => {
  it('lists only links a restricted member reaches, and nothing to a viewer', async () => {
    const mine = await create(ownerAuth, draft(accountB));
    const theirs = await create(ownerAuth, draft(accountA));
    const reached = await make(ownerAuth, linkBody([mine.id]));
    const hidden = await make(ownerAuth, linkBody([theirs.id]));
    const ids = (await listed(restrictedAuth)).map((l) => l.id);
    expect(ids).toContain(reached.id);
    expect(ids).not.toContain(hidden.id);
    expect((await call('GET', 'review-links', viewerAuth)).status).toBe(403);
  });

  it('REV-02 revokes once, ends the reviewer sessions, and revoking again changes nothing', async () => {
    const post = await create(ownerAuth, draft());
    const made = await make(editorAuth, linkBody([post.id]));
    await db.withTenant(workspaceId, { kind: 'reviewer', id: linkId(made) }, (trx) =>
      trx
        .insertInto('review_sessions')
        .values({
          workspace_id: workspaceId,
          review_link_id: linkId(made),
          token_hash: Buffer.alloc(32, 9),
          expires_at: new Date(Date.now() + 3_600_000),
        })
        .execute(),
    );
    const path = `review-links/${made.id}/revoke`;
    expect((await call('POST', path, viewerAuth)).status).toBe(404);
    expect((await call('POST', path, ownerAuth)).status).toBe(204);
    expect((await call('POST', path, editorAuth)).status).toBe(204);
    const [after] = await listed(ownerAuth, `?post=${post.id}`);
    expect(after).toMatchObject({ status: 'revoked', revokedBy: encodePublicId('user', ownerId) });
    const sessions = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('review_sessions')
        .select('id')
        .where('review_link_id', '=', linkId(made))
        .execute(),
    );
    expect(sessions).toEqual([]);
  });

  it('hides a link from a member who neither made it nor reaches its posts', async () => {
    const post = await create(ownerAuth, draft(accountA));
    const made = await make(ownerAuth, linkBody([post.id]));
    const refused = await call('POST', `review-links/${made.id}/revoke`, restrictedAuth);
    expect(refused.status).toBe(404);
    const unknown = encodePublicId('reviewLink', '00000000-0000-0000-0000-000000000000');
    expect((await call('POST', `review-links/${unknown}/revoke`, restrictedAuth)).status).toBe(404);
  });

  it('lets the creator list and revoke a link after losing reach of its posts', async () => {
    const creatorId = await addMember('restricted-creator', { role: 'editor' });
    const creator = await login('restricted-creator');
    const post = await create(ownerAuth, draft(accountB));
    const made = await make(creator, linkBody([post.id]));
    const moved = await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('access_scopes')
        .set({ social_account_id: decodePublicId('socialAccount', accountA) ?? '' })
        .where('user_id', '=', creatorId)
        .executeTakeFirst(),
    );
    expect(Number(moved.numUpdatedRows)).toBe(1);
    const [own] = await listed(creator, `?post=${post.id}`);
    expect(own?.id).toBe(made.id);
    expect(own?.postIds).toEqual([]);
    expect((await call('POST', `review-links/${made.id}/revoke`, creator)).status).toBe(204);
  });

  it('judges list reach over every post in the set, a deleted one and other channels included', async () => {
    const reached = await create(ownerAuth, draft(accountB));
    const other = await create(ownerAuth, draft(accountA));
    const deleted = await create(ownerAuth, draft(accountA));
    const mixed = await make(ownerAuth, linkBody([reached.id, other.id]));
    const withDeleted = await make(ownerAuth, linkBody([reached.id, deleted.id]));
    expect((await call('DELETE', `posts/${deleted.id}`, ownerAuth)).status).toBe(204);
    const ids = (await listed(restrictedAuth, `?post=${reached.id}`)).map((l) => l.id);
    expect(ids).not.toContain(mixed.id);
    expect(ids).not.toContain(withDeleted.id);
    expect((await listed(ownerAuth, `?post=${reached.id}`)).map((l) => l.id)).toContain(
      withDeleted.id,
    );
  });

  it('answers 404 to revoke a link the list hides because a post lost every destination', async () => {
    const first = await create(ownerAuth, draft(accountB));
    const second = await create(ownerAuth, draft(accountB));
    const made = await make(ownerAuth, linkBody([first.id, second.id]));
    expect((await listed(restrictedAuth, `?post=${first.id}`)).map((l) => l.id)).toContain(made.id);
    const ended = await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('review_links')
        .set({ expires_at: new Date(Date.now() - 1000) })
        .where('id', '=', linkId(made))
        .executeTakeFirst(),
    );
    expect(ended.numUpdatedRows).toBe(1n);
    const cleared = await call('PATCH', `posts/${second.id}`, ownerAuth, {
      expectedVersion: second.version,
      destinations: [],
    });
    expect(cleared.status).toBe(200);
    expect((await listed(restrictedAuth, `?post=${first.id}`)).map((l) => l.id)).not.toContain(
      made.id,
    );
    const path = `review-links/${made.id}/revoke`;
    const refused = await call('POST', path, restrictedAuth);
    expect(refused.status).toBe(404);
    const unknown = encodePublicId('reviewLink', '00000000-0000-0000-0000-000000000000');
    const missing = await call('POST', `review-links/${unknown}/revoke`, restrictedAuth);
    const withoutRequest = async (response: Response) => {
      const { error } = (await response.json()) as { error: Record<string, unknown> };
      return { ...error, requestId: undefined };
    };
    expect(await withoutRequest(refused)).toEqual(await withoutRequest(missing));
    const [row] = await listed(ownerAuth, `?post=${first.id}`);
    expect(row?.status).toBe('expired');
  });

  it('audits making and revoking a link as the acting member', async () => {
    const post = await create(ownerAuth, draft());
    const made = await make(ownerAuth, linkBody([post.id]));
    expect((await call('POST', `review-links/${made.id}/revoke`, ownerAuth)).status).toBe(204);
    const rows = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'actor_kind', 'actor_id'])
        .where('resource_id', '=', linkId(made))
        .orderBy('occurred_at')
        .execute(),
    );
    expect(rows).toEqual([
      { action: 'review_link.created', actor_kind: 'user', actor_id: ownerId },
      { action: 'review_link.revoked', actor_kind: 'user', actor_id: ownerId },
    ]);
  });
});
