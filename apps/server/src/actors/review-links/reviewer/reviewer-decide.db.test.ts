import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  create,
  createUser,
  draft,
  errorOf,
  fake,
  insertGrant,
  owner,
  ownerAuth,
  ownerId,
  requested,
  scheduleCall,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { ConsentTestSettings } from '../../../policy/approval-policy/consent/testing.ts';
import type { ApprovalRequestDto } from '../../../steps/approvals/dto.ts';
import {
  addMember,
  decided,
  type Member,
  notificationsFor,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import {
  allowReviewers,
  asReviewer,
  type Made,
  makeLink,
  opened,
  verified,
  verifiedHoursAgo,
} from './testing.ts';

let test: TestDatabase;
let maker: Member;
let other: Member;
let counter = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  maker = await addMember('maker', true);
  other = await addMember('other', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
  await allowReviewers(true);
});

afterEach(() => {
  fake.requireConsent(undefined);
});

interface Setup {
  readonly post: PostDto;
  readonly request: ApprovalRequestDto;
  readonly link: Made;
  readonly cookie: string;
  readonly email: string;
}

interface SetupOptions {
  readonly by?: Member;
  readonly verify?: boolean;
  readonly email?: string;
  readonly post?: PostDto;
}

async function setup(options: SetupOptions = {}): Promise<Setup> {
  counter += 1;
  const by = options.by ?? maker;
  const email = options.email ?? `client${counter}@outside.test`;
  const post = options.post ?? (await requested(await create(ownerAuth, draft())));
  const request = await openRequestOf(post);
  const link = await makeLink(by.auth, [post.id], { inviteeEmail: email });
  const cookie = options.verify === false ? await opened(link.token) : await verified(link, email);
  return { post, request, link, cookie, email };
}

function decide(s: Pick<Setup, 'cookie' | 'request'>, decision = 'approve') {
  const path = `approval-requests/${s.request.id}/decisions`;
  return asReviewer('POST', { cookie: s.cookie, path, body: { decision } });
}

async function refusedWith(s: Setup, code: string, decision = 'approve') {
  const response = await decide(s, decision);
  expect(response.status).toBe(403);
  expect((await errorOf(response)).details).toEqual([{ path: 'authorization', code }]);
}

async function stateOf(s: Setup): Promise<string> {
  return (await openRequestOf(s.post)).state;
}

describe('a reviewer deciding', () => {
  it('approves as the link creator’s vote and closes the request', async () => {
    const s = await setup();
    const response = await decide(s);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ state: 'approved' });
    const row = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('approval_decisions')
        .select(['approver_kind', 'reviewer_email_normalized', 'otp_verified_at'])
        .where('reviewer_email_normalized', '=', s.email)
        .executeTakeFirstOrThrow(),
    );
    expect(row).toMatchObject({ approver_kind: 'reviewer', reviewer_email_normalized: s.email });
    expect(row.otp_verified_at).toBeInstanceOf(Date);
    const audit = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'decision', 'policy_version', 'args_summary', 'request_id'])
        .where('approval_request_id', '=', decodePublicId('approvalRequest', s.request.id))
        .where('actor_kind', '=', 'reviewer')
        .executeTakeFirstOrThrow(),
    );
    expect(audit).toEqual({
      action: 'review_link.decided',
      decision: 'allow',
      policy_version: expect.any(Number),
      args_summary: { decision: 'approve' },
      request_id: expect.any(String),
    });
  });

  it('rejects, and decides a request only once', async () => {
    const s = await setup();
    await setPolicy({ required_approvals: 2 });
    const twice = await setup();
    expect((await decide(twice)).status).toBe(200);
    expect((await decide(twice)).status).toBe(409);
    expect((await decide(s, 'request_changes')).status).toBe(200);
    expect(await stateOf(s)).toBe('rejected');
  });

  it('REV-06 needs a code verified in the last 12 hours', async () => {
    const forwarded = await setup({ verify: false });
    await refusedWith(forwarded, 'otp_required');
    const stale = await setup();
    await verifiedHoursAgo(stale.link, 13);
    await refusedWith(stale, 'otp_required');
  });

  it('answers a request outside the set as missing, like an unknown one', async () => {
    const s = await setup();
    const outside = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(outside);
    expect((await decide({ cookie: s.cookie, request })).status).toBe(404);
    const unknown = { ...request, id: 'apr_00000000000000000000000000' };
    expect((await decide({ cookie: s.cookie, request: unknown })).status).toBe(404);
  });

  it('notifies the requester and the link’s creator of each decision', async () => {
    const s = await setup();
    expect((await decide(s, 'request_changes')).status).toBe(200);
    const kind = 'review_link.changes_requested';
    expect(await notificationsFor(maker.id, kind, s.post)).toHaveLength(1);
    expect(await notificationsFor(ownerId, kind, s.post)).toHaveLength(1);
  });
});

describe('REV-05 live checks', () => {
  it('refuses when the policy no longer allows reviewer approvals', async () => {
    const s = await setup();
    await allowReviewers(false);
    await refusedWith(s, 'reviewer_links_off');
  });

  it('refuses when the snapshot did not allow reviewer approvals', async () => {
    await allowReviewers(false);
    const s = await setup();
    await allowReviewers(true);
    await refusedWith(s, 'reviewer_links_off');
  });

  it('refuses when the creator can no longer approve', async () => {
    const lapsed = await addMember(`lapsed${counter}`, true);
    const s = await setup({ by: lapsed });
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('memberships')
        .set({ can_approve: false })
        .where('workspace_id', '=', workspaceId)
        .where('user_id', '=', lapsed.id)
        .executeTakeFirstOrThrow(),
    );
    await refusedWith(s, 'creator_cannot_approve');
  });

  it('refuses when the creator has left the workspace', async () => {
    const leaver = await addMember(`leaver${counter}`, true);
    const s = await setup({ by: leaver });
    const removed = await owner.withActor(CLI, (trx) =>
      trx
        .deleteFrom('memberships')
        .where('workspace_id', '=', workspaceId)
        .where('user_id', '=', leaver.id)
        .executeTakeFirst(),
    );
    expect(Number(removed.numDeletedRows)).toBe(1);
    await refusedWith(s, 'creator_cannot_approve');
  });

  it('refuses when the invitee has become a member', async () => {
    const label = `joiner${counter}`;
    const s = await setup({ email: `${label}@example.test` });
    const id = await createUser(label);
    await owner.withActor(CLI, (trx) =>
      trx
        .insertInto('memberships')
        .values({ workspace_id: workspaceId, user_id: id, role: 'viewer' })
        .execute(),
    );
    await refusedWith(s, 'invitee_is_member');
  });

  it('stops counting an approval once its link is revoked', async () => {
    await setPolicy({ required_approvals: 2 });
    const s = await setup();
    expect((await decide(s)).status).toBe(200);
    expect((await call('POST', `review-links/${s.link.id}/revoke`, maker.auth)).status).toBe(204);
    expect((await decided(s.request, 'approve', other.auth)).state).toBe('open');
  });
});

describe('the workspace’s own setting', () => {
  const RULES = {
    mode: 'none',
    requiredApprovals: 1,
    allowSelfApproval: false,
    rescheduleToleranceMin: 0,
  };

  async function saveRules(allowReviewerLinks: boolean) {
    const body = { ...RULES, allowReviewerLinks };
    expect((await call('PUT', 'approval-policy', ownerAuth, body)).status).toBe(200);
  }

  async function agentPost() {
    const key = await insertGrant({
      scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
    });
    const post = await requested(await create(key, draft()), {}, key);
    return { key, ...(await setup({ post })) };
  }

  it('keeps a client from approving until an owner turns it on', async () => {
    await saveRules(false);
    const s = await agentPost();
    await refusedWith(s, 'reviewer_links_off');
    expect((await scheduleCall(s.post, { mode: 'asap' }, s.key)).status).toBe(409);
  });

  it('lets a client approve what an agent wrote, so the agent can schedule it', async () => {
    await saveRules(true);
    const s = await agentPost();
    expect(await (await decide(s)).json()).toEqual({ state: 'approved' });
    expect((await scheduleCall(s.post, { mode: 'asap' }, s.key)).status).toBe(200);
  });

  it('stops a client at once when an owner turns it off', async () => {
    await saveRules(true);
    const s = await agentPost();
    await saveRules(false);
    await refusedWith(s, 'reviewer_links_off');
    expect(await stateOf(s)).toBe('open');
  });
});

describe('votes', () => {
  it('REV-04 does not count a link made by the requester unless self-approval is allowed', async () => {
    const s = await setup({ by: { id: '', auth: ownerAuth } });
    expect(await (await decide(s)).json()).toEqual({ state: 'open' });
  });

  it('REV-04 does not count a link made by the sponsor of the requesting key', async () => {
    const key = await insertGrant({
      scopes: ['posts:read', 'posts:draft', 'posts:submit'],
      sponsorUserId: maker.id,
    });
    const post = await requested(await create(ownerAuth, draft()), {}, key);
    const s = await setup({ post });
    expect(await (await decide(s)).json()).toEqual({ state: 'open' });
    await setPolicy({ allow_self_approval: true });
    const allowed = await setup({
      by: maker,
      post: await requested(await create(ownerAuth, draft()), {}, key),
    });
    expect(await (await decide(allowed)).json()).toEqual({ state: 'approved' });
  });

  it('REV-08 lets one address decide once across links, whatever its casing', async () => {
    await setPolicy({ required_approvals: 2 });
    const s = await setup({ email: `Twice${counter}@Outside.test` });
    const second = await makeLink(other.auth, [s.post.id], { inviteeEmail: s.email.toLowerCase() });
    const cookie = await verified(second, s.email.toLowerCase());
    expect((await decide(s)).status).toBe(200);
    expect((await decide({ cookie, request: s.request })).status).toBe(409);
  });

  it('REV-08 counts a member and their own links as one vote', async () => {
    await setPolicy({ required_approvals: 2 });
    const s = await setup();
    expect((await decided(s.request, 'approve', maker.auth)).state).toBe('open');
    expect(await (await decide(s)).json()).toEqual({ state: 'open' });
    expect((await decided(s.request, 'approve', other.auth)).state).toBe('approved');
  });

  it('REV-07 never approves a request that needs a person’s consent, but may reject it', async () => {
    fake.requireConsent(ConsentTestSettings);
    const s = await setup();
    await refusedWith(s, 'consent_required');
    expect((await decide(s, 'reject')).status).toBe(200);
  });
});
