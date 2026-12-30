import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE, createTestInstance, errorOf, loginAs, requestAs } from '../../base/http/testing.ts';
import { eraseDeletedPosts } from '../../flow/posts/draft/erase-deleted.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  CLI,
  create,
  db,
  draft,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  requested,
  scheduleCall,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { type DeletionLog, deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { readLog } from '../../infrastructure/deletion-log/read.ts';
import {
  addMember,
  type Member,
  openRequestOf,
  reauthenticatedHoursAgo,
  setPolicy,
} from '../../steps/approvals/testing.ts';
import { lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import { tablesHolding } from '../../testing/tables-holding.ts';
import {
  allowReviewers,
  asReviewer,
  linkIdOf,
  type Made,
  makeLink,
  verified,
} from './reviewer/testing.ts';

let test: TestDatabase;
let root: string;
let log: DeletionLog;
let app: Hono;
let auth: Auth;
let maker: Member;
let admin: Member;
let count = 0;
let email: string;
let name: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  root = await mkdtemp(join(tmpdir(), 'kronaut-erase-'));
  log = deletionLogIn(root, pino({ level: 'silent' }));
  await log.ensure();
  app = createTestInstance({ db, deletionLog: log }).app;
  auth = await loginAs(app, 'owner');
  maker = await addMember('maker', true);
  admin = await addMember('admin', true);
  await allowReviewers(true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
  await rm(root, { recursive: true, force: true });
});

beforeEach(async () => {
  count += 1;
  email = `client${count}@outside.test`;
  name = `Ana Nováková ${count}`;
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
});

const asOwner = <T>(query: ReturnType<typeof sql<T>>) =>
  owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);

function erasure(method: 'GET' | 'POST', link: Made, by: Auth = auth, on = app): Promise<Response> {
  const workspace = encodePublicId('workspace', workspaceId);
  const url = `${BASE}/v1/workspaces/${workspace}/review-links/${link.id}/erase-reviewer`;
  return requestAs(on, by, { method, url });
}

async function erase(link: Made): Promise<void> {
  expect((await erasure('POST', link)).status).toBe(204);
}

async function invited(post: PostDto): Promise<Made> {
  return await makeLink(maker.auth, [post.id], { inviteeEmail: email, inviteeName: name });
}

async function approvedBy(post: PostDto): Promise<Made> {
  const link = await invited(post);
  const cookie = await verified(link, email);
  const comment = { cookie, path: `posts/${post.id}/comments`, body: { body: 'Fine by me' } };
  expect((await asReviewer('POST', comment)).status).toBe(201);
  const request = await openRequestOf(post);
  const path = `approval-requests/${request.id}/decisions`;
  const decided = await asReviewer('POST', { cookie, path, body: { decision: 'approve' } });
  expect(decided.status).toBe(200);
  return link;
}

const asked = async () => await requested(await create(ownerAuth, draft()));

function decisionsOf(link: Made) {
  return db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const { rows } = await sql`
      select d.reviewer_email, d.decision, r.state,
             approval_qualifying_votes(d.workspace_id, d.request_id) as votes
        from approval_decisions d
        join approval_requests r on r.workspace_id = d.workspace_id and r.id = d.request_id
       where d.review_link_id = ${linkIdOf(link)}`.execute(trx);
    return rows;
  });
}

const placeholderOf = (link: Made) => `erased-${linkIdOf(link)}@erased.invalid`;

describe('erasing a reviewer', () => {
  it('leaves the address and name in no table, whichever of their links is named', async () => {
    const first = await approvedBy(await asked());
    const expired = await approvedBy(await asked());
    await asOwner(sql`
      update review_links set expires_at = now() - interval '1 minute' where id = ${linkIdOf(expired)}`);
    const unused = await invited(await asked());
    expect(await tablesHolding(owner, email)).toEqual(
      expect.arrayContaining(['public.approval_decisions', 'public.review_links']),
    );
    expect(await tablesHolding(owner, name)).toEqual(
      expect.arrayContaining(['public.comments', 'public.review_links']),
    );
    await erase(unused);
    expect(await tablesHolding(owner, email)).toEqual([]);
    expect(await tablesHolding(owner, name)).toEqual([]);
    for (const link of [first, expired]) {
      expect(await decisionsOf(link)).toMatchObject([
        { reviewer_email: placeholderOf(first), decision: 'approve', state: 'approved' },
      ]);
    }
  });

  it('takes the vote from an open request, also when the link had expired', async () => {
    await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
    const link = await approvedBy(await asked());
    await asOwner(sql`
      update review_links set expires_at = now() - interval '1 minute' where id = ${linkIdOf(link)}`);
    expect(await decisionsOf(link)).toMatchObject([{ votes: 1, state: 'open' }]);
    await erase(link);
    expect(await decisionsOf(link)).toMatchObject([{ votes: 0, state: 'open' }]);
  });

  it('writes the audit rows and one line of the log, and does nothing the second time', async () => {
    const first = await invited(await asked());
    const second = await invited(await asked());
    await erase(first);
    await erase(first);
    await erase(second);
    const ids = [first, second].map(linkIdOf);
    const rows = await asOwner(sql<{ action: string; args: unknown; actor_id: string }>`
      select action, args_summary as args, actor_id from audit_events
       where resource_id in (${sql.join(ids)}) and action in ('reviewer.erased', 'review_link.revoked')
       order by action`);
    expect(rows).toEqual([
      { action: 'review_link.revoked', args: {}, actor_id: ownerId },
      { action: 'review_link.revoked', args: {}, actor_id: ownerId },
      { action: 'reviewer.erased', args: { review_links: ids }, actor_id: ownerId },
    ]);
    const { entries } = await readLog([log.path]);
    const mine = entries.filter(
      (e) => e.kind === 'reviewer.erased' && e.reviewLinkIds[0] === ids[0],
    );
    expect(mine).toMatchObject([{ workspaceId, reviewLinkIds: ids, confirmed: true }]);
  });

  it('leaves another workspace’s link to the same address alone', async () => {
    const elsewhere = await db.withActor({ kind: 'user', id: ownerId }, async (trx) => {
      const { rows } = await sql<{ id: string }>`
        select workspace_id as id from provision_organization('Other', 'Other', ${`other-${count}`}, 'UTC')`.execute(
        trx,
      );
      return rows[0]?.id ?? '';
    });
    await db.withTenant(elsewhere, { kind: 'user', id: ownerId }, (trx) =>
      sql`insert into review_links (workspace_id, token_hash, invitee_email, invitee_email_normalized, invitee_name,
                                    expires_at, created_by)
          values (${elsewhere}, sha256(${email}::bytea), ${email}, ${email}, ${name}, now() + interval '1 day',
                  ${ownerId})`.execute(trx),
    );
    await erase(await invited(await asked()));
    const kept = await asOwner(sql`
      select invitee_email, invitee_name, revoked_at from review_links where workspace_id = ${elsewhere}`);
    expect(kept).toEqual([{ invitee_email: email, invitee_name: name, revoked_at: null }]);
  });

  it('names the scheduled posts that go out on their approval', async () => {
    const going = await asked();
    const link = await approvedBy(going);
    const waiting = await approvedBy(await asked());
    expect((await scheduleCall(going, { mode: 'asap' })).status).toBe(200);
    const preview = await erasure('GET', link);
    expect(preview.status).toBe(200);
    expect(await preview.json()).toEqual({
      reviewLinkIds: [link.id, waiting.id],
      scheduledPosts: 1,
      posts: [{ id: going.id, excerpt: 'Ahoj', scheduledAt: expect.any(String) }],
    });
    await erase(link);
    const [destination] = await asOwner(sql<{ state: string }>`
      select state from post_destinations where post_id = ${internal(going.id)}`);
    expect(destination?.state).toBe('scheduled');
    expect(await (await erasure('GET', link)).json()).toEqual({
      reviewLinkIds: [],
      scheduledPosts: 0,
      posts: [],
    });
  });

  it('lets the same person be invited and vote again', async () => {
    await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
    const post = await asked();
    const before = await approvedBy(post);
    await erase(before);
    const after = await approvedBy(post);
    expect(await decisionsOf(after)).toMatchObject([{ reviewer_email: email, votes: 1 }]);
    await erase(after);
    expect(await decisionsOf(after)).toMatchObject([{ reviewer_email: placeholderOf(after) }]);
    expect(await decisionsOf(before)).toMatchObject([{ reviewer_email: placeholderOf(before) }]);
  });

  it('shows the link as erased in the list', async () => {
    const link = await invited(await asked());
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/review-links`;
    const read = async () => {
      const response = await requestAs(app, auth, { method: 'GET', url });
      const { items } = (await response.json()) as { items: Made[] };
      return items.find(({ id }) => id === link.id);
    };
    expect(await read()).toMatchObject({ erased: false, inviteeEmail: email });
    await erase(link);
    expect(await read()).toMatchObject({ erased: true, inviteeName: null, status: 'revoked' });
  });
});

describe('what an erasure reaches', () => {
  it('ends a ready export and starts one being made over', async () => {
    await asOwner(sql`
      insert into workspace_exports
        (workspace_id, requested_by_user_id, state, run_id, bytes, started_at, finished_at, expires_at) values
        (${workspaceId}, ${ownerId}, 'ready', null, 1, now(), now(), now() + interval '3 days'),
        (${workspaceId}, ${ownerId}, 'running', gen_random_uuid(), null, now(), null, null)`);
    await erase(await invited(await asked()));
    const rows = await asOwner(sql`
      select state, outdated, expires_at <= clock_timestamp() as ended from workspace_exports order by state`);
    expect(rows).toEqual([
      { state: 'ready', outdated: true, ended: true },
      { state: 'running', outdated: true, ended: null },
    ]);
  });

  it('finds a reviewer whose link is past the first page of the list', async () => {
    const oldest = await invited(await asked());
    const newer = await makeLink(maker.auth, [(await asked()).id], {
      inviteeEmail: 'later@outside.test',
    });
    const base = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/review-links`;
    const read = async (query: string) => {
      const response = await requestAs(app, auth, {
        method: 'GET',
        url: `${base}?limit=1${query}`,
      });
      expect(response.status).toBe(200);
      return (await response.json()) as { items: Made[]; nextCursor: string | null };
    };
    const first = await read('');
    expect(first).toMatchObject({ items: [{ id: newer.id }], nextCursor: newer.id });
    expect(await read(`&cursor=${newer.id}`)).toMatchObject({ items: [{ id: oldest.id }] });
  });

  it('splits the audit rows of a reviewer with very many links', async () => {
    const link = await invited(await asked());
    await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      sql`insert into review_links (workspace_id, token_hash, invitee_email, invitee_email_normalized, expires_at, created_by)
          select ${workspaceId}, sha256((${email} || n)::bytea), ${email}, ${email}, now() + interval '1 day', ${ownerId}
            from generate_series(1, 120) n`.execute(trx),
    );
    await erase(link);
    const rows = await asOwner(sql`
      select jsonb_array_length(args_summary->'review_links') as links from audit_events
       where resource_id = ${linkIdOf(link)} and action = 'reviewer.erased' order by links`);
    expect(rows).toEqual([{ links: 41 }, { links: 80 }]);
  });
});

describe('who may erase a reviewer', () => {
  it('lets an admin, but none who is limited to some channels, and no key', async () => {
    const roles = async (role: string, scope: string) => {
      await asOwner(sql`
        update memberships set role = ${role}, resource_scope = ${scope}
         where workspace_id = ${workspaceId} and user_id = ${admin.id}`);
    };
    const by = await loginAs(app, 'admin');
    const link = await invited(await asked());
    await roles('admin', 'restricted');
    expect((await erasure('GET', link, by)).status).toBe(403);
    expect((await erasure('POST', link, by)).status).toBe(403);
    const key = await insertGrant({ scopes: ['posts:read', 'posts:draft'] });
    expect([401, 403]).toContain((await erasure('GET', link, key)).status);
    expect([401, 403]).toContain((await erasure('POST', link, key)).status);
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
    await roles('admin', 'workspace');
    expect((await erasure('POST', link, by)).status).toBe(204);
    expect(await tablesHolding(owner, email)).toEqual([]);
  });

  it('refuses an editor, even the link’s maker, and a viewer', async () => {
    const link = await invited(await asked());
    for (const by of [await loginAs(app, 'maker'), await loginAs(app, 'viewer')]) {
      expect((await erasure('GET', link, by)).status).toBe(403);
      expect((await erasure('POST', link, by)).status).toBe(403);
    }
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
  });

  it('asks an owner to confirm after 10 minutes', async () => {
    const link = await invited(await asked());
    await reauthenticatedHoursAgo(ownerId, 1);
    const refused = await erasure('POST', link);
    expect(refused.status).toBe(403);
    expect((await errorOf(refused)).details).toEqual([
      { path: 'authorization', code: 'reauth_required' },
    ]);
    await reauthenticatedHoursAgo(ownerId, 0);
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
  });

  it('answers 404 for a link that is not there', async () => {
    const link = await invited(await asked());
    const unknown = encodePublicId('reviewLink', '00000000-0000-0000-0000-000000000000');
    expect((await erasure('GET', { ...link, id: unknown })).status).toBe(404);
    expect((await erasure('POST', { ...link, id: unknown })).status).toBe(404);
  });

  it('never makes a link for an erased address', async () => {
    const post = await asked();
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/review-links`;
    const body = {
      postIds: [post.id],
      inviteeEmail: 'Erased-1@Erased.invalid',
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    };
    const response = await requestAs(app, auth, { method: 'POST', url, body });
    expect(response.status).toBe(400);
    expect((await errorOf(response)).details).toMatchObject([{ path: 'body.inviteeEmail' }]);
  });
});

describe('erasing beside something else', () => {
  const holdComment = (link: Made) => (trx: TenantDb) =>
    sql`select 1 from comments where review_link_id = ${linkIdOf(link)} for update`.execute(trx);
  const waiting = (count: number) =>
    vi.waitFor(async () => expect(await lockWaiters(owner)).toBe(count), { timeout: 10_000 });

  it('erases once when two owners ask at once', async () => {
    const link = await invited(await asked());
    const answers = await Promise.all([1, 2].map(() => erasure('POST', link)));
    expect(answers.map((answer) => answer.status)).toEqual([204, 204]);
    const rows = await asOwner(sql`
      select 1 from audit_events where resource_id = ${linkIdOf(link)} and action = 'reviewer.erased'`);
    expect(rows).toHaveLength(1);
  });

  it('erases or refuses a vote that is cast at the same moment', async () => {
    await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
    const post = await asked();
    const link = await invited(post);
    const cookie = await verified(link, email);
    const path = `approval-requests/${(await openRequestOf(post)).id}/decisions`;
    await Promise.all([
      asReviewer('POST', { cookie, path, body: { decision: 'approve' } }),
      erase(link),
    ]);
    expect(await tablesHolding(owner, email)).toEqual([]);
  });

  it('holds off the erasing of a deleted post with their comment and vote', async () => {
    const link = await approvedBy(await asked());
    const deleted = await asked();
    await approvedBy(deleted);
    await asOwner(
      sql`update posts set deleted_at = now() - interval '40 days' where id = ${internal(deleted.id)}`,
    );
    let sweep: Promise<string> | undefined;
    const answer = await whileHeld(
      owner,
      holdComment(link),
      () => erasure('POST', link),
      async () => {
        sweep = eraseDeletedPosts({ db, logger: pino({ level: 'silent' }) });
        await waiting(2);
      },
    );
    expect(answer.status).toBe(204);
    expect(JSON.parse((await sweep) ?? '')).toMatchObject({ posts: 1, failed: 0 });
  });

  it('answers 409 when a link was just made that it did not revoke', async () => {
    const link = await invited(await asked());
    await asOwner(sql`
      create function pg_temp_late_link() returns trigger language plpgsql as $$ begin
        insert into public.review_links (workspace_id, token_hash, invitee_email, invitee_email_normalized, expires_at, created_by)
        values (new.workspace_id, sha256('late'), new.invitee_email, new.invitee_email_normalized, now() + interval '1 day', new.revoked_by);
        return new; end $$`);
    await asOwner(sql`
      create trigger late_link after update of revoked_at on review_links for each row execute function pg_temp_late_link()`);
    try {
      expect((await erasure('POST', link)).status).toBe(409);
    } finally {
      await asOwner(sql`drop function pg_temp_late_link() cascade`);
    }
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
  });

  it('answers 404 when the workspace closes while it waits', async () => {
    const link = await invited(await asked());
    const close = (trx: TenantDb) =>
      sql`update workspaces set deletion_requested_at = now() where id = ${workspaceId}`.execute(
        trx,
      );
    const answer = await whileHeld(owner, close, () => erasure('POST', link));
    expect(answer.status).toBe(404);
    await asOwner(
      sql`update workspaces set deletion_requested_at = null where id = ${workspaceId}`,
    );
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
  });

  it.each([
    { end: 'signed out', status: 401 },
    { end: 'made an editor', status: 403 },
  ])('erases nothing for an admin who is $end while it waits', async ({ end, status }) => {
    const link = await invited(await asked());
    const other = await addMember(`admin-${status}`, true);
    await asOwner(sql`update memberships set role = 'admin' where user_id = ${other.id}`);
    const by = await loginAs(app, `admin-${status}`);
    const lose = (trx: TenantDb) =>
      end === 'signed out'
        ? sql`delete from sessions where user_id = ${other.id}`.execute(trx)
        : sql`update memberships set role = 'editor' where user_id = ${other.id}`.execute(trx);
    const answer = await whileHeld(owner, lose, () => erasure('POST', link, by));
    expect(answer.status).toBe(status);
    expect(await tablesHolding(owner, email)).toContain('public.review_links');
  });

  it('changes nothing when the log cannot be written', async () => {
    const link = await invited(await asked());
    const broken = deletionLogIn('/dev/null/nowhere', pino({ level: 'silent' }));
    const { app: failing } = createTestInstance({ db, deletionLog: broken });
    const signedIn = await loginAs(failing, 'owner');
    expect((await erasure('POST', link, signedIn, failing)).status).toBe(500);
    const [row] = await asOwner(sql`
      select invitee_email, revoked_at from review_links where id = ${linkIdOf(link)}`);
    expect(row).toEqual({ invitee_email: email, revoked_at: null });
  });
});
