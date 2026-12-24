import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addMember,
  decideCall,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
  withdrawCall,
} from '../../../steps/approvals/testing.ts';
import { assign, newBrand } from '../../../steps/brands/testing.ts';
import {
  type Auth,
  accountA,
  accountB,
  call,
  create,
  doc,
  draft,
  fetched,
  grantAuth,
  insertGrant,
  owner,
  ownerAuth,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  viewerAuth,
} from '../testing.ts';
import type { PostDto, PostSummaryDto } from './dto.ts';

let test: TestDatabase;
let approver: Member;
let second: Member;

const LOCAL = '2034-03-07T10:00:00';
const AT = { scheduleLocal: LOCAL, scheduleTz: TZ };
const WEEK = 'from=2034-03-05T23:00:00Z&to=2034-03-12T23:00:00Z';

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('asked-approver', true);
  second = await addMember('asked-second', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: true });
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('approval_requests')
      .set({ state: 'withdrawn', resolved_at: new Date() })
      .where('state', '=', 'open')
      .execute(),
  );
});

async function listed(query: string, auth: Auth = ownerAuth) {
  const response = await call('GET', `posts?${query}`, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as { items: PostSummaryDto[]; truncated: boolean };
}

async function idsOf(query: string, auth: Auth = ownerAuth): Promise<string[]> {
  return (await listed(query, auth)).items.map(({ id }) => id);
}

async function found(query: string, { id }: PostDto) {
  const items = (await listed(query)).items.filter((item) => item.id === id);
  expect(items.length).toBeLessThanOrEqual(1);
  return items[0];
}

async function asked(scheduleLocal: string | null = LOCAL, auth: Auth = ownerAuth) {
  const schedule = scheduleLocal === null ? {} : { schedule: { ...AT, scheduleLocal } };
  return await requested(await create(auth, draft()), schedule, auth);
}

async function approved(scheduleLocal: string | null = LOCAL): Promise<PostDto> {
  const post = await asked(scheduleLocal);
  const request = await openRequestOf(post);
  expect(await decided(request, 'approve', approver.auth)).toMatchObject({ state: 'approved' });
  return await fetched(post);
}

async function done(call: Promise<Response>): Promise<PostDto> {
  const response = await call;
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

const WAITING = `${WEEK}&waiting=true`;
const DRAFTS = 'unscheduled=true&limit=100';

describe('an approved post that is not scheduled', () => {
  it('stays at the time it was approved for', async () => {
    const post = await approved();
    expect(await found(WAITING, post)).toMatchObject({
      publishSummary: 'draft',
      approvalRequest: { state: 'approved', ...AT },
    });
    expect(await found(WEEK, post)).toBeUndefined();
    expect(await idsOf('waiting=true')).not.toContain(post.id);
  });

  it('says so among the drafts, with or without a time', async () => {
    const timed = await approved();
    const loose = await approved(null);
    expect((await found(DRAFTS, timed))?.approvalRequest).toEqual({ state: 'approved', ...AT });
    expect((await found(DRAFTS, loose))?.approvalRequest).toEqual({
      state: 'approved',
      scheduleLocal: null,
      scheduleTz: null,
    });
    expect(await found(WAITING, loose)).toBeUndefined();
  });

  it('no longer counts once the post was edited', async () => {
    const post = await approved();
    await done(
      call('PATCH', `posts/${post.id}`, ownerAuth, {
        expectedVersion: post.version,
        items: [{ doc: doc('Something else') }],
      }),
    );
    expect(await found(WAITING, post)).toBeUndefined();
    expect((await found(DRAFTS, post))?.approvalRequest).toBeNull();
  });

  it('gives way to a newer request, whatever became of it', async () => {
    const post = await requested(await approved(), {
      schedule: { ...AT, scheduleLocal: '2034-03-08T10:00:00' },
    });
    expect((await found(WAITING, post))?.approvalRequest).toMatchObject({
      state: 'open',
      scheduleLocal: '2034-03-08T10:00:00',
    });
    const request = await openRequestOf(post);
    expect((await withdrawCall(request, ownerAuth)).status).toBe(200);
    expect(await found(WAITING, post)).toBeUndefined();
    expect((await found(DRAFTS, post))?.approvalRequest).toBeNull();
  });

  it('is an ordinary entry once scheduled, unscheduled or canceled', async () => {
    const post = await done(scheduleCall(await approved(), { mode: 'instant', ...AT }));
    const entry = await found(WAITING, post);
    expect(entry).toMatchObject({ publishSummary: 'scheduled', approvalRequest: null });
    const version = { expectedVersion: post.version };
    await done(call('POST', `posts/${post.id}/unschedule`, ownerAuth, version));
    expect(await found(WAITING, post)).toBeUndefined();
    expect((await found(DRAFTS, post))?.approvalRequest).toBeNull();

    const other = await done(scheduleCall(await approved(), { mode: 'instant', ...AT }));
    const canceled = { expectedVersion: other.version };
    await done(call('POST', `posts/${other.id}/cancel`, ownerAuth, canceled));
    expect(await found(WAITING, other)).toMatchObject({
      publishSummary: 'canceled',
      approvalRequest: null,
    });
  });

  it('does not count when its channels were canceled without a new version', async () => {
    const post = await approved();
    await owner.withActor(SYSTEM, async (trx) => {
      const id = decodePublicId('destination', post.destinations[0]?.id ?? '') ?? '';
      const { numUpdatedRows } = await trx
        .updateTable('post_destinations')
        .set({ state: 'canceled', state_reason: 'user_canceled', version: sql`version + 1` })
        .where('id', '=', id)
        .executeTakeFirstOrThrow();
      expect(numUpdatedRows).toBe(1n);
    });
    expect(await fetched(post)).toMatchObject({ version: post.version });
    expect(await found(WAITING, post)).toBeUndefined();
    expect((await found(DRAFTS, post))?.approvalRequest).toBeNull();
  });
});

async function placeFirst(post: PostDto, at: string): Promise<void> {
  const id = decodePublicId('destination', post.destinations[0]?.id ?? '') ?? '';
  const { numUpdatedRows } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ scheduled_local: at, scheduled_tz: 'UTC', scheduled_at: new Date(`${at}Z`) })
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  expect(numUpdatedRows).toBe(1n);
}

describe('posts waiting for approval', () => {
  it('come soonest first, those without a time last, and say when some are missing', async () => {
    const loose = await asked(null);
    const late = await asked('2034-05-02T10:00:00');
    const soon = await asked('2034-05-01T10:00:00');
    await create(ownerAuth, draft());
    expect(await listed('waiting=true')).toMatchObject({
      items: [{ id: soon.id }, { id: late.id }, { id: loose.id }],
      truncated: false,
    });
    expect(await listed('waiting=true&limit=1')).toMatchObject({
      items: [{ id: soon.id, approvalRequest: { state: 'open' } }],
      truncated: true,
    });
    expect((await listed('waiting=true&limit=3')).truncated).toBe(false);
  });

  it('take the time from the request, not from a time the post was left with', async () => {
    const left = await asked('2034-05-01T10:00:00');
    expect((await withdrawCall(await openRequestOf(left), ownerAuth)).status).toBe(200);
    const again = await requested(await fetched(left));
    const timed = await asked('2034-05-02T10:00:00');
    const { items } = await listed('waiting=true');
    expect(items.map(({ id }) => id)).toEqual([timed.id, again.id]);
    expect(items[1]?.approvalRequest).toMatchObject({ state: 'open', scheduleLocal: null });
  });

  it('are listed once, also when another destination has a time of its own', async () => {
    const post = await create(ownerAuth, {
      items: [{ doc: doc('Two channels') }],
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post' },
      ],
    });
    await requested(post, { schedule: AT });
    await placeFirst(post, '2034-03-09T10:00:00');
    expect(await idsOf('waiting=true')).toEqual([post.id]);
    expect((await found(WAITING, post))?.approvalRequest).toMatchObject(AT);
    await placeFirst(post, '2034-04-09T10:00:00');
    expect((await found(WAITING, post))?.approvalRequest).toMatchObject(AT);
  });

  it.each([
    'waiting=true&limit=0',
    'waiting=true&limit=101',
    'waiting=yes',
    'waiting=true&unscheduled=true',
    `waiting=for_me&${WEEK}`,
    'waiting=true&from=2034-03-05T23:00:00Z',
  ])('refuse %s', async (query) => {
    expect((await call('GET', `posts?${query}`, ownerAuth)).status).toBe(422);
  });
});

describe('posts waiting for my decision', () => {
  async function decidable(post: PostDto, auth: Auth, decision = 'approve'): Promise<boolean> {
    const shown = (await idsOf('waiting=for_me', auth)).includes(post.id);
    const answer = await decideCall(await openRequestOf(post), decision, auth);
    expect(answer.status === 200).toBe(shown);
    return shown;
  }

  it('leave out the one I voted on while it needs more votes', async () => {
    await setPolicy({ required_approvals: 2 });
    const post = await asked();
    expect(await decidable(post, approver.auth)).toBe(true);
    expect(await decidable(post, approver.auth)).toBe(false);
    expect(await idsOf('waiting=true', approver.auth)).toEqual([post.id]);
    expect(await decidable(post, second.auth)).toBe(true);
  });

  it('hold my own request only while self-approval is on now and was on then', async () => {
    await setPolicy({ allow_self_approval: false });
    const then = await asked(LOCAL, approver.auth);
    await setPolicy({ allow_self_approval: true });
    expect(await decidable(then, approver.auth)).toBe(false);
    const post = await asked(LOCAL, approver.auth);
    await setPolicy({ allow_self_approval: false });
    expect(await decidable(post, approver.auth)).toBe(false);
    expect(await idsOf('waiting=for_me', second.auth)).toEqual([then.id, post.id]);
    await setPolicy({ allow_self_approval: true });
    expect(await decidable(post, approver.auth)).toBe(true);
  });

  it("count a request of my key as mine and follow the brand's own rule", async () => {
    const scopes = ['posts:read', 'posts:draft', 'posts:submit'];
    const key = await insertGrant({ scopes, sponsorUserId: approver.id });
    const strict = await newBrand('Asked strict');
    await assign(accountA, strict);
    const path = `approval-policy/brands/${strict.id}`;
    const rule = {
      mode: 'required',
      requiredApprovals: 1,
      allowReviewerLinks: false,
      rescheduleToleranceMin: 0,
    };
    const put = async (allowSelfApproval: boolean) =>
      expect((await call('PUT', path, ownerAuth, { ...rule, allowSelfApproval })).status).toBe(200);
    await put(true);
    const post = await asked(LOCAL, key);
    await call('DELETE', path, ownerAuth);
    await put(false);
    expect(await decidable(post, approver.auth)).toBe(false);
    await call('DELETE', path, ownerAuth);
    expect(await decidable(post, approver.auth)).toBe(true);
    await assign(accountA, null);
  });

  it('are none for a member who may not approve, and none for a key', async () => {
    const post = await asked();
    expect(await idsOf('waiting=true', viewerAuth)).toEqual([post.id]);
    expect(await decidable(post, viewerAuth)).toBe(false);
    expect(await idsOf('waiting=for_me', grantAuth)).toEqual([]);
  });
});
