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
  owner,
  ownerAuth,
  requested,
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
}

async function setup(options: SetupOptions = {}): Promise<Setup> {
  counter += 1;
  const by = options.by ?? maker;
  const email = options.email ?? `client${counter}@outside.test`;
  const post = await requested(await create(ownerAuth, draft()));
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

  it('refuses a request on a post outside the set', async () => {
    const s = await setup();
    const outside = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(outside);
    const response = await decide({ cookie: s.cookie, request });
    expect((await errorOf(response)).details).toEqual([
      { path: 'authorization', code: 'not_in_review_set' },
    ]);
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

describe('votes', () => {
  it('REV-04 does not count a link made by the requester unless self-approval is allowed', async () => {
    const s = await setup({ by: { id: '', auth: ownerAuth } });
    expect(await (await decide(s)).json()).toEqual({ state: 'open' });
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
