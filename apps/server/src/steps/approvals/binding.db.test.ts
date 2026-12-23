import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  accountB,
  call,
  create,
  doc,
  draft,
  errorOf,
  grantAuth,
  inMinutes,
  insertAccount,
  insertGrant,
  ownerAuth,
  requested,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { join, leave, newGroup, pickedPost } from '../groups/testing.ts';
import type { ApprovalRequestDto } from './dto.ts';
import {
  addMember,
  decided,
  destinationsOf,
  type Member,
  openRequestOf,
  setPolicy,
} from './testing.ts';

let test: TestDatabase;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('approver', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', allow_self_approval: false, reschedule_tolerance_min: 30 });
});

async function fresh(post: PostDto): Promise<PostDto> {
  const response = await call('GET', `posts/${post.id}`, ownerAuth);
  return (await response.json()) as PostDto;
}

async function approved(body: object = {}): Promise<[PostDto, ApprovalRequestDto]> {
  const post = await requested(await create(ownerAuth, draft()), body);
  const request = await decided(await openRequestOf(post), 'approve', approver.auth);
  return [await fresh(post), request];
}

function at(local: string, minutes: number): string {
  return Temporal.PlainDateTime.from(local).add({ minutes }).toString();
}

function instant(post: PostDto, scheduleLocal: string) {
  return scheduleCall(post, { mode: 'instant', scheduleLocal, scheduleTz: TZ });
}

function reschedule(post: PostDto, scheduleLocal: string) {
  return call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
    expectedVersion: post.version,
    scheduleLocal,
    scheduleTz: TZ,
  });
}

async function expectApprovalRequired(response: Response): Promise<void> {
  expect(response.status).toBe(403);
  expect((await errorOf(response)).code).toBe('approval_required');
}

async function expectOutside(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  expect(await errorOf(response)).toMatchObject({
    code: 'unprocessable',
    details: [{ path: 'body.scheduleLocal', code: 'outside_approved_schedule' }],
  });
}

describe('scheduling under a required policy (APR-01)', () => {
  it('refuses a post without an approval (APR-03)', async () => {
    await expectApprovalRequired(
      await scheduleCall(await create(ownerAuth, draft()), { mode: 'asap' }),
    );
  });

  it('schedules an approved post and binds the destination to the request', async () => {
    const [post, request] = await approved();
    const response = await scheduleCall(post, { mode: 'asap' });
    expect(response.status).toBe(200);
    expect(await destinationsOf(post)).toEqual([
      expect.objectContaining({
        state: 'scheduled',
        approval_request_id: decodePublicId('approvalRequest', request.id),
        approval_schedule_bound: false,
        approved_scheduled_local: null,
      }),
    ]);
  });

  it('lets an API key schedule only what was approved', async () => {
    const [post] = await approved();
    const response = await scheduleCall(post, { mode: 'asap' }, grantAuth);
    expect(response.status).toBe(200);
    await expectApprovalRequired(
      await scheduleCall(await create(ownerAuth, draft()), { mode: 'asap' }, grantAuth),
    );
  });

  it('lets a later rejection overrule an earlier approval of the same content', async () => {
    const [approvedPost] = await approved();
    const again = await requested(approvedPost);
    await decided(await openRequestOf(again), 'reject', approver.auth);
    await expectApprovalRequired(await instant(await fresh(again), inMinutes(120)));
  });

  it('refuses content edited after the approval', async () => {
    const [post] = await approved();
    const edited = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      items: [{ doc: doc('Iný text') }],
    });
    expect(edited.status).toBe(200);
    await expectApprovalRequired(await scheduleCall(await fresh(post), { mode: 'asap' }));
    expect((await destinationsOf(post))[0]?.state).toBe('draft');
  });

  it('refuses a destination added after the approval', async () => {
    const [post] = await approved();
    const edited = await call('PATCH', `posts/${post.id}`, ownerAuth, {
      expectedVersion: post.version,
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post' },
      ],
    });
    expect(edited.status).toBe(200);
    await expectApprovalRequired(await scheduleCall(await fresh(post), { mode: 'asap' }));
  });

  it('holds a bound schedule to the approved time within the tolerance', async () => {
    const shown = inMinutes(24 * 60);
    const [post] = await approved({ schedule: { scheduleLocal: shown, scheduleTz: TZ } });
    await expectOutside(await instant(post, at(shown, 31)));
    const response = await instant(post, at(shown, 20));
    expect(response.status).toBe(200);
    expect(await destinationsOf(post)).toEqual([
      expect.objectContaining({
        state: 'scheduled',
        approval_schedule_bound: true,
        approved_scheduled_local: Temporal.PlainDateTime.from(shown).toString().replace('T', ' '),
        approved_scheduled_tz: TZ,
        approved_tolerance_min: 30,
      }),
    ]);
  });

  it('refuses a bound schedule in another time zone', async () => {
    const shown = inMinutes(24 * 60);
    const [post] = await approved({ schedule: { scheduleLocal: shown, scheduleTz: TZ } });
    const response = await scheduleCall(post, {
      mode: 'instant',
      scheduleLocal: shown,
      scheduleTz: 'Europe/Prague',
    });
    await expectOutside(response);
  });

  it('holds each queued destination to the approved time on its own', async () => {
    const shown = Temporal.PlainDateTime.from(inMinutes(24 * 60));
    const later = shown.add({ hours: 3 });
    const slot = (local: Temporal.PlainDateTime) => ({
      weekday: local.dayOfWeek,
      time: local.toPlainTime().toString({ smallestUnit: 'minute' }),
    });
    const queue = (channel: string, local: Temporal.PlainDateTime) =>
      call('PUT', `channels/${channel}/queue`, ownerAuth, { timezone: TZ, slots: [slot(local)] });
    const [onTime, offTime] = [await insertAccount('On time'), await insertAccount('Off time')];
    await queue(onTime, shown);
    await queue(offTime, later);
    const body = {
      items: [{ doc: doc('Ahoj') }],
      destinations: [onTime, offTime].map((accountId) => ({ accountId, publishType: 'post' })),
    };
    const post = await requested(await create(ownerAuth, body), {
      schedule: { scheduleLocal: shown.toString(), scheduleTz: TZ },
    });
    await decided(await openRequestOf(post), 'approve', approver.auth);
    await expectOutside(await scheduleCall(await fresh(post), { mode: 'queue' }));
    await queue(offTime, shown);
    expect((await scheduleCall(await fresh(post), { mode: 'queue' })).status).toBe(200);
  });

  it('schedules unbound outside the approved time once the policy no longer requires approval', async () => {
    const shown = inMinutes(24 * 60);
    const [post] = await approved({ schedule: { scheduleLocal: shown, scheduleTz: TZ } });
    await setPolicy({ mode: 'none', allow_self_approval: false, reschedule_tolerance_min: 30 });
    const response = await instant(post, at(shown, 120));
    expect(response.status).toBe(200);
    expect(await destinationsOf(post)).toEqual([
      expect.objectContaining({
        state: 'scheduled',
        approval_request_id: null,
        approval_schedule_bound: null,
      }),
    ]);
  });
});

describe('a post picked through a group', () => {
  it('needs an approval like any other post (APR-03)', async () => {
    const group = await newGroup('Unapproved');
    await join(group, accountA, accountB);
    const post = await pickedPost([accountA, group.id], [accountB, group.id]);
    await expectApprovalRequired(await scheduleCall(post, { mode: 'asap' }));
    expect((await destinationsOf(post)).map((row) => row.state)).toEqual(['draft', 'draft']);
  });

  it('publishes to the channels that were approved, whatever joins or leaves the group later (APR-04)', async () => {
    const group = await newGroup('Snapshot at approval');
    await join(group, accountA);
    const post = await requested(await pickedPost([accountA, group.id]));
    const request = await decided(await openRequestOf(post), 'approve', approver.auth);
    await join(group, accountB);
    await leave(group, accountA);

    const response = await scheduleCall(await fresh(post), { mode: 'asap' });
    expect(response.status).toBe(200);
    const scheduled = (await response.json()) as PostDto;
    expect(scheduled.destinations.map((d) => [d.accountId, d.state])).toEqual([
      [accountA, 'scheduled'],
    ]);
    expect((await destinationsOf(post)).map((row) => row.approval_request_id)).toEqual([
      decodePublicId('approvalRequest', request.id),
    ]);
  });
});

describe('rescheduling a bound destination', () => {
  it('keeps the binding within the tolerance and refuses a time outside it (APR-03)', async () => {
    const shown = inMinutes(24 * 60);
    const [approvedPost, request] = await approved({
      schedule: { scheduleLocal: shown, scheduleTz: TZ },
    });
    const first = await instant(approvedPost, shown);
    expect(first.status).toBe(200);
    const post = (await first.json()) as PostDto;

    await expectOutside(await reschedule(post, at(shown, 45)));
    const moved = await reschedule(post, at(shown, -25));
    expect(moved.status).toBe(200);
    expect(await destinationsOf(post)).toEqual([
      expect.objectContaining({
        state: 'scheduled',
        approval_request_id: decodePublicId('approvalRequest', request.id),
        approval_schedule_bound: true,
      }),
    ]);
  });

  it('keeps an unbound approval across a reschedule', async () => {
    const [approvedPost, request] = await approved();
    const first = await instant(approvedPost, inMinutes(120));
    expect(first.status).toBe(200);
    const moved = await reschedule((await first.json()) as PostDto, inMinutes(48 * 60));
    expect(moved.status).toBe(200);
    expect((await destinationsOf(approvedPost))[0]?.approval_request_id).toBe(
      decodePublicId('approvalRequest', request.id),
    );
  });
});

describe('who may schedule', () => {
  it('refuses agent-written content under an exempt policy (AUTHZ-05)', async () => {
    await setPolicy({ mode: 'none' });
    const key = await insertGrant({ scopes: ['posts:read', 'posts:draft'] });
    const post = await create(key, draft());
    const response = await scheduleCall(post, { mode: 'asap' });
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'approval_required',
      message: 'Agent-written content needs an approval.',
    });
    expect((await destinationsOf(post))[0]?.state).toBe('draft');
  });

  it('schedules agent-written content once it is approved', async () => {
    const key = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:submit'] });
    const post = await requested(await create(key, draft()), {}, key);
    await decided(await openRequestOf(post), 'approve', approver.auth);
    await setPolicy({ mode: 'none' });
    expect((await scheduleCall(await fresh(post), { mode: 'asap' })).status).toBe(200);
  });

  it('never counts an exempt policy for an API key', async () => {
    await setPolicy({ mode: 'none' });
    const post = await create(ownerAuth, draft());
    const response = await scheduleCall(post, { mode: 'asap' }, grantAuth);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'approval_required',
      message: 'This action needs an approved request first.',
    });
    expect((await scheduleCall(post, { mode: 'asap' })).status).toBe(200);
  });

  it('refuses a key outside its channels before it looks at the approval', async () => {
    const key = await insertGrant({
      scopes: ['posts:read', 'posts:schedule'],
      accounts: [accountB],
    });
    const response = await scheduleCall(await create(ownerAuth, draft()), { mode: 'asap' }, key);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({
      code: 'forbidden',
      details: [{ path: 'authorization', code: 'out_of_scope' }],
    });
  });

  it('reports a time outside the approved slot before a missing approval', async () => {
    const shown = inMinutes(24 * 60);
    const [post] = await approved({ schedule: { scheduleLocal: shown, scheduleTz: TZ } });
    await expectOutside(
      await scheduleCall(
        post,
        { mode: 'instant', scheduleLocal: at(shown, 90), scheduleTz: TZ },
        grantAuth,
      ),
    );
  });

  it('asks a key for an approval when an exempt policy drops the approved slot', async () => {
    const shown = inMinutes(24 * 60);
    const [post] = await approved({ schedule: { scheduleLocal: shown, scheduleTz: TZ } });
    await setPolicy({ mode: 'none' });
    const body = { mode: 'instant', scheduleLocal: at(shown, 90), scheduleTz: TZ };
    await expectApprovalRequired(await scheduleCall(post, body, grantAuth));
    expect((await scheduleCall(post, { ...body, scheduleLocal: shown }, grantAuth)).status).toBe(
      200,
    );
  });
});
