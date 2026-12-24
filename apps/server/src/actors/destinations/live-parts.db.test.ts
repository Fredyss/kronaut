import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  call,
  create,
  doc,
  errorOf,
  inMinutes,
  insertGrant,
  internal,
  jobRunAt,
  owner,
  ownerAuth,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../steps/approvals/testing.ts';
import { act, auditsOf, eventsOf, type InState, ok } from './testing.ts';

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
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

const DAY = 24 * 60;
const WEEK = 7 * DAY;

function delayed() {
  return {
    items: [{ doc: doc('Hlavný') }, { role: 'thread', doc: doc('Neskôr'), delayMinutes: 30 }],
    destinations: [{ accountId: accountA, publishType: 'post' }],
  };
}

function destination(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'version', 'state', 'state_reason', 'run_at', 'deadline_at'])
      .select(['scheduled_at', 'scheduled_local', 'approval_request_id', 'cancel_requested_at'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

const STEPS = {
  waiting: [
    `state = 'publishing', lease_until = now() + interval '2 minutes',
     claimed_attempt_id = gen_random_uuid()`,
    `state = 'retry_wait', state_reason = 'part_waiting', lease_until = null,
     run_at = now() + interval '30 minutes'`,
  ],
  verifying: [
    `state = 'publishing', lease_until = now() + interval '2 minutes',
     claimed_attempt_id = gen_random_uuid()`,
    `state = 'verifying', state_reason = 'ambiguous_response', lease_until = null`,
  ],
  blocked: [`state = 'blocked', state_reason = 'account_needs_reauth'`],
} as const;

async function live(
  post: PostDto,
  state: keyof typeof STEPS,
  publishedMinutesAgo = 5,
): Promise<InState> {
  const { id } = await destination(post);
  await owner.withActor(SYSTEM, async (trx) => {
    for (const step of STEPS[state]) {
      await sql`update post_destinations set ${sql.raw(step)}, version = version + 1
                 where id = ${id}`.execute(trx);
    }
    await sql`update post_destinations
                 set published_at = now() - make_interval(mins => ${publishedMinutesAgo}),
                     remote_id = 'live-1'
               where id = ${id}`.execute(trx);
    await sql`insert into destination_items (workspace_id, destination_id, position, role, state,
                remote_id, send_started_at, confirmed_at, delay_minutes)
              values (${workspaceId}, ${id}, 0, 'main', 'confirmed', 'live-1', now(), now(), null),
                     (${workspaceId}, ${id}, 1, 'thread', 'pending', null, null, null, 30)`.execute(
      trx,
    );
  });
  const { version } = await destination(post);
  return { post, destinationId: id, publicId: encodePublicId('destination', id), version };
}

async function scheduledPost(auth: Auth = ownerAuth, post?: PostDto): Promise<PostDto> {
  const target = post ?? (await create(auth, delayed()));
  const at = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
  const response = await scheduleCall(target, at, auth);
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

async function approvedPost(auth: Auth = ownerAuth): Promise<PostDto> {
  await setPolicy({ mode: 'required', reschedule_tolerance_min: 30 });
  const slot = { scheduleLocal: inMinutes(120), scheduleTz: TZ };
  const post = await requested(await create(auth, delayed()), { schedule: slot });
  await decided(await openRequestOf(post), 'approve', approver.auth);
  const read = await call('GET', `posts/${post.id}`, ownerAuth);
  return await scheduledPost(auth, (await read.json()) as PostDto);
}

async function askCancel(post: PostDto): Promise<void> {
  const response = await call('POST', `posts/${post.id}/cancel`, ownerAuth, {
    expectedVersion: post.version,
  });
  expect(response.status).toBe(200);
}

function settle(target: InState, columns: string) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set ${sql.raw(columns)}, version = version + 1
         where id = ${target.destinationId}`.execute(trx),
  );
}

function sendRest(target: InState, minutes: number | null, auth: Auth = ownerAuth) {
  const at =
    minutes === null
      ? { mode: 'asap' }
      : { mode: 'instant', scheduleLocal: inMinutes(minutes), scheduleTz: TZ };
  return act(target, 'send-again', at, auth);
}

async function refusedAs(response: Response, code: string): Promise<void> {
  expect(response.status).toBe(422);
  expect((await errorOf(response)).details).toEqual([{ path: 'body.scheduleLocal', code }]);
}

async function newKey(): Promise<{ auth: Auth; id: string }> {
  const auth = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  return { auth, id: encodePublicId('grant', row.id) };
}

describe('sending the rest of a live post later', () => {
  it('moves only the open parts and keeps the planned time of the post', async () => {
    const target = await live(await approvedPost(), 'blocked');
    const before = await destination(target.post);
    const post = await ok(await sendRest(target, 3 * DAY));
    const after = await destination(target.post);
    const at = Temporal.PlainDateTime.from(inMinutes(3 * DAY)).toZonedDateTime(TZ);
    expect(after).toMatchObject({
      state: 'scheduled',
      scheduled_local: before.scheduled_local,
      scheduled_at: before.scheduled_at,
      approval_request_id: before.approval_request_id,
    });
    expect(Math.abs((after.run_at?.getTime() ?? 0) - at.epochMilliseconds)).toBeLessThan(61_000);
    expect((after.deadline_at?.getTime() ?? 0) - (after.run_at?.getTime() ?? 0)).toBe(
      6 * 3_600_000,
    );
    expect(await jobRunAt(target.destinationId)).toEqual(after.run_at);
    expect(post.scheduleLocal).toBe(target.post.scheduleLocal);
    expect(post.destinations[0]).toMatchObject({
      nextPartAt: after.run_at?.toISOString(),
      scheduledAt: before.scheduled_at?.toISOString(),
    });
  });

  it('is covered by the approval until seven days after the main post, at once or at a time', async () => {
    const inside = await live(await approvedPost(), 'blocked', WEEK - 60);
    await ok(await sendRest(inside, 50));
    const past = await live(await approvedPost(), 'blocked', WEEK - 60);
    await refusedAs(await sendRest(past, 70), 'rest_too_late');
    const now = await live(await approvedPost(), 'blocked', WEEK - 60);
    await ok(await sendRest(now, null));
    const over = await live(await approvedPost(), 'blocked', WEEK + 1);
    await refusedAs(await sendRest(over, null), 'rest_too_late');
    expect((await destination(over.post)).state).toBe('blocked');
  });

  it('stays refused after the seven days when the rules no longer ask for an approval', async () => {
    const target = await live(await approvedPost(), 'blocked', WEEK + 1);
    await setPolicy({ mode: 'none' });
    await refusedAs(await sendRest(target, null), 'rest_too_late');
  });

  it('ends a cancel request from before, so it cannot stop the rest again', async () => {
    const target = await live(await scheduledPost(), 'blocked');
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set cancel_requested_at = now()
           where id = ${target.destinationId}`.execute(trx),
    );
    expect((await destination(target.post)).cancel_requested_at).not.toBeNull();
    await ok(await sendRest(target, null));
    expect((await destination(target.post)).cancel_requested_at).toBeNull();
  });

  it('is refused to a key once someone asked to cancel', async () => {
    const { auth } = await newKey();
    const again = async (canceled: boolean) => {
      const target = await live(await approvedPost(auth), 'verifying');
      if (canceled) await askCancel(target.post);
      await settle(target, `state = 'unconfirmed', state_reason = 'verify_inconclusive'`);
      const { version } = await destination(target.post);
      const at = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
      return (by: Auth, more = {}) =>
        act({ ...target, version }, 'send-again', { ...at, ...more }, by);
    };
    const unasked = await (await again(false))(auth);
    expect(unasked.status).toBe(422);
    expect((await errorOf(unasked)).details).toContainEqual(
      expect.objectContaining({ code: 'duplicate_risk' }),
    );
    const send = await again(true);
    const refused = await send(auth);
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('conflict');
    await ok(await send(ownerAuth, { acknowledgeDuplicate: true }));
  });

  it('keeps the post from being deleted until the rest is canceled', async () => {
    const target = await live(await scheduledPost(), 'blocked');
    await ok(await sendRest(target, DAY));
    const refused = await call('DELETE', `posts/${target.post.id}`, ownerAuth);
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('destination_live');
    const { version } = await destination(target.post);
    await ok(await act({ ...target, version }, 'cancel'));
    expect((await call('DELETE', `posts/${target.post.id}`, ownerAuth)).status).toBe(204);
  });

  it('has no such limit when no person approved the post', async () => {
    const target = await live(await scheduledPost(), 'blocked', WEEK + 1);
    await ok(await sendRest(target, null));
  });

  it('lets a key send it only inside the approved slot', async () => {
    const { auth } = await newKey();
    const target = await live(await approvedPost(auth), 'blocked');
    await refusedAs(await sendRest(target, 3 * DAY, auth), 'outside_approved_schedule');
    await ok(await sendRest(target, 125, auth));
  });

  it('is refused to a key after the seven days, also inside the approved slot', async () => {
    const { auth } = await newKey();
    const over = await live(await approvedPost(auth), 'blocked', WEEK + 1);
    await refusedAs(await sendRest(over, 120, auth), 'rest_too_late');
    const inside = await live(await approvedPost(auth), 'blocked', WEEK - DAY);
    await ok(await sendRest(inside, 120, auth));
  });

  it('is refused by the database itself after the seven days', async () => {
    const target = await live(await approvedPost(), 'blocked', WEEK + 1);
    const forced = owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set state = 'scheduled', state_reason = null, run_at = now(),
                 version = version + 1 where id = ${target.destinationId}`.execute(trx),
    );
    await expect(forced).rejects.toMatchObject({ code: 'KR004' });
  });
});

async function partsOf(target: InState) {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_items')
      .select('state')
      .where('destination_id', '=', target.destinationId)
      .orderBy('position')
      .execute(),
  );
  return rows.map((row) => row.state);
}

describe('canceling the rest', () => {
  it('drops a waiting part at once', async () => {
    const target = await live(await scheduledPost(), 'waiting');
    const post = await ok(await act(target, 'cancel'));
    expect(post.destinations[0]).toMatchObject({ state: 'canceled', nextPartAt: null });
    expect(post.destinations[0]?.publishedAt).not.toBeNull();
    expect(await partsOf(target)).toEqual(['confirmed', 'skipped']);
    expect(await jobRunAt(target.destinationId)).toBeUndefined();
    expect(await auditsOf(target.destinationId)).toContainEqual(
      expect.objectContaining({
        action: 'destination.canceled',
        args_summary: { fromState: 'retry_wait', fromReason: 'part_waiting' },
      }),
    );
  });

  it('drops a rest that a person scheduled for later', async () => {
    const target = await live(await scheduledPost(), 'blocked');
    await ok(await sendRest(target, DAY));
    const { version } = await destination(target.post);
    await ok(await act({ ...target, version }, 'cancel'));
    expect(await partsOf(target)).toEqual(['confirmed', 'skipped']);
  });

  it('comes with the cancel of the whole post', async () => {
    const target = await live(await scheduledPost(), 'waiting');
    const response = await call('POST', `posts/${target.post.id}/cancel`, ownerAuth, {
      expectedVersion: target.post.version,
    });
    expect(response.status).toBe(200);
    expect(await partsOf(target)).toEqual(['confirmed', 'skipped']);
  });

  it('is remembered while an unclear answer is being checked', async () => {
    const target = await live(await scheduledPost(), 'verifying');
    const response = await call('POST', `posts/${target.post.id}/cancel`, ownerAuth, {
      expectedVersion: target.post.version,
    });
    expect(response.status).toBe(200);
    const after = await destination(target.post);
    expect(after.state).toBe('verifying');
    expect(after.cancel_requested_at).not.toBeNull();
  });

  it('is refused for a destination that is not live', async () => {
    const post = await scheduledPost();
    const { id, version } = await destination(post);
    const publicId = encodePublicId('destination', id);
    const response = await act({ post, destinationId: id, publicId, version }, 'cancel');
    expect(response.status).toBe(409);
    expect((await destination(post)).state).toBe('scheduled');
  });
});

describe('a revoke while a part waits', () => {
  async function grantStanding(grantId: string) {
    const granted = await call('POST', 'standing-approvals', ownerAuth, {
      grantId,
      channelIds: [accountA],
      windowEnd: Temporal.Now.instant().add({ hours: 72 }).toString(),
    });
    expect(granted.status).toBe(201);
    const [standing] = ((await granted.json()) as { items: { id: string }[] }).items;
    if (standing === undefined) throw new Error('no standing approval was granted');
    return standing;
  }

  async function covered() {
    const key = await newKey();
    const standing = await grantStanding(key.id);
    const target = await live(await scheduledPost(key.auth), 'waiting');
    const revoke = async (what: string) => {
      const path = what === 'key' ? `grants/${key.id}` : `standing-approvals/${standing.id}`;
      expect((await call('POST', `${path}/revoke`, ownerAuth)).status).toBe(204);
      expect(await destination(target.post)).toMatchObject({
        state: 'blocked',
        state_reason: 'policy_denied',
      });
    };
    return { key, target, revoke };
  }

  function sending(target: InState) {
    return owner.withActor(SYSTEM, (trx) =>
      sql`update destination_items set state = 'sending', send_started_at = now()
           where destination_id = ${target.destinationId} and position = 1`.execute(trx),
    );
  }

  it.each(['standing approval', 'key'])('stops it at once when the %s is revoked', async (what) => {
    const { target, revoke } = await covered();
    await revoke(what);
    expect(await jobRunAt(target.destinationId)).toBeUndefined();
  });

  it.each(['standing approval', 'key'])(
    'tells the admins who get no other notice when the %s is revoked',
    async (what) => {
      const admin = await addMember(`admin-${what}`, false);
      await owner.withActor(SYSTEM, (trx) =>
        sql`update memberships set role = 'admin' where user_id = ${admin.id}`.execute(trx),
      );
      const { target, revoke } = await covered();
      await revoke(what);
      const told = await owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('notifications')
          .select(['user_id', 'kind'])
          .where('destination_id', '=', target.destinationId)
          .where('kind', 'in', ['destination.blocked', 'standing_approval.voided'])
          .execute(),
      );
      expect(told).toContainEqual({ user_id: admin.id, kind: 'destination.blocked' });
      expect(new Set(told.map((notice) => notice.user_id)).size).toBe(told.length);
      expect(told.map((notice) => notice.kind)).toContain('standing_approval.voided');
    },
  );

  it.each(['standing approval', 'key'])('sends one event when the %s is revoked', async (what) => {
    const { target, revoke } = await covered();
    await revoke(what);
    expect(await eventsOf(target)).toEqual([{ type: 'destination.blocked', attempt: null }]);
  });

  it.each(['standing approval', 'key'])(
    'fails a part the rate limit refused when the %s is revoked',
    async (what) => {
      const { target, revoke } = await covered();
      await settle(target, `state_reason = 'rate_limited'`);
      await sending(target);
      await revoke(what);
      expect(await partsOf(target)).toEqual(['confirmed', 'failed']);
    },
  );

  it('sends an event too when a person moves the rest the key scheduled', async () => {
    const { key, target, revoke } = await covered();
    await revoke('standing approval');
    await grantStanding(key.id);
    await ok(
      await sendRest(
        { ...target, version: (await destination(target.post)).version },
        120,
        key.auth,
      ),
    );
    const moved = await call('POST', `posts/${target.post.id}/reschedule`, ownerAuth, {
      expectedVersion: (
        (await (await call('GET', `posts/${target.post.id}`, ownerAuth)).json()) as PostDto
      ).version,
      scheduleLocal: inMinutes(180),
      scheduleTz: TZ,
    });
    expect(moved.status).toBe(200);
    expect((await destination(target.post)).state).toBe('blocked');
    expect(await eventsOf(target)).toHaveLength(2);
  });

  it('keeps a refused part in flight when an earlier send of it is in doubt', async () => {
    const { target, revoke } = await covered();
    await settle(target, `state_reason = 'rate_limited'`);
    await sending(target);
    await owner.withActor(SYSTEM, (trx) =>
      sql`insert into publish_attempts (workspace_id, destination_id, attempt_no, kind, worker_id,
            post_version, item_position, public_send_at, outcome, finished_at)
          values (${workspaceId}, ${target.destinationId}, 98, 'publish', 'test',
            1, 1, now(), 'interrupted', now())`.execute(trx),
    );
    await revoke('key');
    expect(await partsOf(target)).toEqual(['confirmed', 'sending']);
  });

  it('lets the key send a refused part again under a new standing approval', async () => {
    const { key, target, revoke } = await covered();
    await settle(target, `state_reason = 'rate_limited'`);
    await sending(target);
    await revoke('standing approval');
    await grantStanding(key.id);
    const { version } = await destination(target.post);
    await ok(await sendRest({ ...target, version }, 120, key.auth));
  });

  it('keeps a part in flight that may be live', async () => {
    const { target, revoke } = await covered();
    await settle(target, `state_reason = 'transient_error'`);
    await sending(target);
    await revoke('key');
    expect(await partsOf(target)).toEqual(['confirmed', 'sending']);
    const { version } = await destination(target.post);
    const refused = await sendRest({ ...target, version }, null);
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).details).toContainEqual(
      expect.objectContaining({ code: 'duplicate_risk' }),
    );
  });
});
