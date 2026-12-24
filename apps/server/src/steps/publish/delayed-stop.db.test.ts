import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sweepDue } from './sweeps.ts';
import {
  allowParts,
  approveByPerson,
  makeDue,
  member,
  partStates,
  reply,
  revoke,
  row,
  scheduleByKey,
  waiting,
} from './testing/delayed.ts';
import type { FakeHook } from './testing/fake.ts';
import {
  audits,
  CLI,
  createUser,
  deps,
  fake,
  fixture,
  owner,
  publish,
  queuedRunAt,
  SYSTEM,
  seed,
  setPaused,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from './testing/harness.ts';
import type { Seeded } from './testing.ts';
import { runVerify } from './verify/verify.ts';

let test: TestDatabase;
let users = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-delayed-stop');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

beforeEach(async () => {
  allowParts();
  await setPolicy('none');
});

afterEach(() => {
  fake.configureChain({});
});

const BLOCKED = { state: 'blocked', state_reason: 'policy_denied' };

function setPolicy(mode: 'none' | 'required', approvals = 1) {
  return owner.withActor(CLI, (trx) =>
    trx
      .updateTable('approval_policies')
      .set({ mode, required_approvals: approvals, allow_self_approval: true })
      .where('workspace_id', '=', workspaceId)
      .where('brand_id', 'is', null)
      .execute(),
  );
}

async function editor(canApprove = false): Promise<string> {
  const id = await createUser(`editor-${users++}`);
  await member(id, 'editor', canApprove);
  return id;
}

async function sendWhile(seeded: Seeded, during: FakeHook): Promise<void> {
  fake.script({ kind: 'publish', remoteId: `m-${seeded.destinationId}`, afterPublic: during });
  await publish(seeded);
  expect((await partStates(seeded))[0]).toBe('confirmed');
}

async function checking(options: Parameters<typeof seed>[0]): Promise<Seeded> {
  fake.configure({ mode: 'deterministic_id', windowMs: 3_600_000, poll: false });
  const seeded = await seed(options);
  fake.script({ kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' });
  await publish(seeded);
  expect((await row(seeded)).state).toBe('verifying');
  await updateDestination(
    seeded,
    sql`run_at = now() - interval '1 second', cancel_requested_at = now()`,
  );
  return seeded;
}

async function whenDue(seeded: Seeded) {
  expect((await row(seeded)).state_reason).toBe('part_waiting');
  const start = fake.calls.length;
  await makeDue(seeded);
  await publish(seeded);
  return { ...(await row(seeded)), sent: fake.calls.length - start };
}

function notices(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('notifications')
      .select(['kind', 'user_id'])
      .where('destination_id', '=', seeded.destinationId)
      .orderBy('kind')
      .execute(),
  );
}

async function admin(): Promise<string> {
  const id = await editor();
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('memberships')
      .set({ role: 'admin' })
      .where('workspace_id', '=', workspaceId)
      .where('user_id', '=', id)
      .execute(),
  );
  return id;
}

async function createdBy(seeded: Seeded, userId: string): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('posts')
      .set({ created_by_user_id: userId })
      .where('id', '=', seeded.postId)
      .execute(),
  );
}

describe('who is told that the rest was stopped', () => {
  const STOPPED = 'destination.blocked';

  it('are the owner and the creator when it stops as the part before is confirmed', async () => {
    const creatorId = await editor();
    const seeded = await seed({ items: [reply('later', 30)], schedulerId: creatorId });
    await createdBy(seeded, creatorId);
    await approveByPerson(seeded);
    const sponsorId = await editor();
    await scheduleByKey(seeded, { standing: false, sponsorId });
    await sendWhile(seeded, () => member(sponsorId, null));
    expect(await row(seeded)).toMatchObject(BLOCKED);
    const told = await notices(seeded);
    expect(told).toHaveLength(2);
    expect(told).toEqual(
      expect.arrayContaining([
        { kind: STOPPED, user_id: fixture.ownerUserId },
        { kind: STOPPED, user_id: creatorId },
      ]),
    );
  });

  it('are the owner and the creator when it stops once due', async () => {
    const schedulerId = await editor();
    const seeded = await waiting(30, schedulerId);
    await createdBy(seeded, schedulerId);
    await member(schedulerId, 'viewer');
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
    const told = await notices(seeded);
    expect(told).toHaveLength(2);
    expect(told).toEqual(
      expect.arrayContaining([
        { kind: STOPPED, user_id: fixture.ownerUserId },
        { kind: STOPPED, user_id: schedulerId },
      ]),
    );
  });

  it('are the other admins too under a standing approval, and nobody twice', async () => {
    const seeded = await seed({ items: [reply('later', 30)] });
    const key = await scheduleByKey(seeded, { standing: true });
    const adminId = await admin();
    await sendWhile(seeded, () => revoke('standing', key));
    await member(adminId, null);
    expect(await notices(seeded)).toEqual([
      { kind: STOPPED, user_id: adminId },
      { kind: 'standing_approval.voided', user_id: fixture.ownerUserId },
    ]);
  });

  it('is nobody when a person cancels', async () => {
    const seeded = await seed({ items: [reply('later', 30)] });
    await sendWhile(seeded, async () => {
      await updateDestination(seeded, sql`cancel_requested_at = now()`);
    });
    expect((await row(seeded)).state).toBe('canceled');
    expect(await notices(seeded)).toEqual([]);
  });
});

describe('a stop that comes while the part before is being sent', () => {
  it('drops the rest when a person cancels', async () => {
    const seeded = await seed({ items: [reply('later', 30)] });
    await sendWhile(seeded, async () => {
      await updateDestination(seeded, sql`cancel_requested_at = now()`);
    });
    expect(await row(seeded)).toMatchObject({ state: 'canceled', state_reason: 'user_canceled' });
    expect(await partStates(seeded)).toEqual(['confirmed', 'skipped']);
    expect(await queuedRunAt(seeded)).toBeUndefined();
    expect((await audits(seeded)).map((entry) => entry.action)).toEqual(['destination.canceled']);
  });

  it.each([
    ['with a delay', 30],
    ['without one', undefined],
  ])('drops a part %s when the cancel came during a check', async (_, delay) => {
    const seeded = await checking({ items: [reply('later', delay)] });
    fake.scriptVerify({ kind: 'found', remoteId: `m-${seeded.destinationId}` });
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    await publish(seeded);
    expect(await row(seeded)).toMatchObject({ state: 'canceled', state_reason: 'user_canceled' });
    expect(await partStates(seeded)).toEqual(['confirmed', 'skipped']);
  });

  it.each(['standing', 'key'] as const)(
    'ends as canceled, not as a draft, when the %s was revoked as well',
    async (what) => {
      const seeded = await checking({});
      const key = await scheduleByKey(seeded, { standing: true });
      fake.scriptVerify({ kind: 'absent' });
      await runVerify(deps, { workspaceId, id: seeded.destinationId });
      expect((await row(seeded)).state).toBe('retry_wait');
      await revoke(what, key);
      await makeDue(seeded);
      const start = fake.calls.length;
      await publish(seeded);
      expect(await row(seeded)).toMatchObject({ state: 'canceled', state_reason: 'user_canceled' });
      expect(await partStates(seeded)).toEqual(['skipped']);
      expect(fake.calls.length).toBe(start);
    },
  );

  it('drops a post that the check found missing', async () => {
    const seeded = await checking({});
    fake.scriptVerify({ kind: 'absent' });
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    expect((await row(seeded)).state).toBe('retry_wait');
    await makeDue(seeded);
    await publish(seeded);
    expect(await row(seeded)).toMatchObject({ state: 'canceled', published_at: null });
  });

  it.each(['standing', 'key'] as const)('blocks the rest when the %s is revoked', async (what) => {
    const seeded = await seed({ items: [reply('later', 30)] });
    const key = await scheduleByKey(seeded, { standing: true });
    await sendWhile(seeded, () => revoke(what, key));
    expect(await row(seeded)).toMatchObject({ ...BLOCKED, standing_approval_id: key.standingId });
    expect(await queuedRunAt(seeded)).toBeUndefined();
    const attempt = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('publish_attempts')
        .select('id')
        .where('destination_id', '=', seeded.destinationId)
        .executeTakeFirstOrThrow(),
    );
    expect(await audits(seeded)).toEqual([
      expect.objectContaining({ action: 'destination.blocked', correlation_id: attempt.id }),
    ]);
  });

  it('blocks the rest when the member who scheduled it is removed', async () => {
    const schedulerId = await editor();
    const seeded = await seed({ items: [reply('later', 30)], schedulerId });
    await sendWhile(seeded, () => member(schedulerId, null));
    expect(await row(seeded)).toMatchObject(BLOCKED);
    expect(await partStates(seeded)).toEqual(['confirmed', 'pending']);
    expect(await queuedRunAt(seeded)).toBeUndefined();
  });

  it.each([true, false])(
    'blocks it when the sponsor is removed, standing: %s',
    async (standing) => {
      const sponsorId = await editor();
      const seeded = await seed({ items: [reply('later', 30)] });
      if (!standing) await approveByPerson(seeded);
      await scheduleByKey(seeded, { standing, sponsorId });
      await sendWhile(seeded, () => member(sponsorId, null));
      expect(await row(seeded)).toMatchObject(BLOCKED);
      expect(await queuedRunAt(seeded)).toBeUndefined();
    },
  );

  it('keeps the rest waiting when the member only loses the right to schedule', async () => {
    const schedulerId = await editor();
    const seeded = await seed({ items: [reply('later', 30)], schedulerId });
    await sendWhile(seeded, () => member(schedulerId, 'viewer'));
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it('keeps it waiting when the key of a post a person approved is revoked', async () => {
    const seeded = await seed({ items: [reply('later', 30)] });
    await approveByPerson(seeded);
    const key = await scheduleByKey(seeded, { standing: false });
    await sendWhile(seeded, () => revoke('key', key));
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });
});

describe('a change while a part waits is found when it is due', () => {
  it.each([true, false])('sponsor may no longer schedule, standing: %s', async (standing) => {
    const sponsorId = await editor();
    const seeded = await waiting();
    if (!standing) await approveByPerson(seeded);
    await scheduleByKey(seeded, { standing, sponsorId });
    await member(sponsorId, 'viewer');
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it('scheduler removed', async () => {
    const schedulerId = await editor();
    const seeded = await waiting(30, schedulerId);
    await member(schedulerId, null);
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it('key expired under a standing approval', async () => {
    const seeded = await waiting();
    const { keyId } = await scheduleByKey(seeded, { standing: true });
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update access_grants set created_at = now() - interval '2 days',
                expires_at = now() - interval '1 hour' where id = ${keyId}`.execute(trx);
    });
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it.each([
    ['the agent', 'access_grants', true],
    ['the agent of a post a person approved', 'access_grants', false],
    ['the standing approval, though its window is over', 'standing_approvals', true],
  ] as const)('a restore paused %s (ADR-0111)', async (_, table, standing) => {
    const seeded = await waiting();
    if (!standing) await approveByPerson(seeded);
    const { keyId, standingId } = await scheduleByKey(seeded, { standing });
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      if (table === 'access_grants') {
        await trx
          .updateTable(table)
          .set({ paused_at: new Date() })
          .where('id', '=', keyId)
          .execute();
        return;
      }
      await sql`update standing_approvals set created_at = now() - interval '2 hours',
                window_start = now() - interval '2 hours', window_end = now(), paused_at = now()
                where id = ${standingId}`.execute(trx);
    });
    expect(await whenDue(seeded)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it('standing window over: the part still goes out', async () => {
    const seeded = await waiting();
    const { standingId } = await scheduleByKey(seeded, { standing: true });
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update standing_approvals set created_at = now() - interval '2 hours',
                window_start = now() - interval '2 hours', window_end = now()
                where id = ${standingId}`.execute(trx);
    });
    expect(await whenDue(seeded)).toMatchObject({ state: 'published', sent: 1 });
  });

  it.each([
    ['keeps the right to approve', true, { state: 'published', sent: 1 }],
    ['may no longer approve', false, { ...BLOCKED, sent: 0 }],
  ])('the granter of a standing approval %s', async (_, canApprove, outcome) => {
    const granterId = await editor(true);
    const seeded = await waiting();
    await scheduleByKey(seeded, { standing: true, granterId });
    await member(granterId, 'editor', canApprove);
    expect(await whenDue(seeded)).toMatchObject(outcome);
  });

  it.each([
    ['leaves', null],
    ['loses the right', 'editor'],
  ] as const)('goes out when the person who approved it %s', async (_, role) => {
    await setPolicy('required');
    const approverId = await editor(true);
    const seeded = await seed({ items: [reply('later', 30)] });
    await approveByPerson(seeded, approverId);
    await publish(seeded);
    await member(approverId, role);
    expect(await whenDue(seeded)).toMatchObject({ state: 'published', sent: 1 });
  });

  it('stricter rules: only a part a person approved still goes out', async () => {
    const schedulerId = await editor();
    const approved = await waiting(30, schedulerId);
    await approveByPerson(approved);
    const plain = await waiting(30, schedulerId);
    const standing = await waiting();
    await scheduleByKey(standing, { standing: true });
    await setPolicy('required', 2);
    expect(await whenDue(approved)).toMatchObject({ state: 'published', sent: 1 });
    expect(await whenDue(plain)).toMatchObject({ ...BLOCKED, sent: 0 });
    expect(await whenDue(standing)).toMatchObject({ ...BLOCKED, sent: 0 });
  });

  it.each([
    ['needs_reauth', 'account_needs_reauth'],
    ['disconnected', 'account_disconnected'],
  ])('channel %s', async (status, reason) => {
    const seeded = await waiting();
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`update social_accounts set status = ${status} where id = ${seeded.accountId}`.execute(
        trx,
      );
    });
    expect(await whenDue(seeded)).toMatchObject({
      state: 'blocked',
      state_reason: reason,
      sent: 0,
    });
  });

  it('main post deleted on the network', async () => {
    const seeded = await waiting();
    fake.script({
      kind: 'fail',
      at: 'before_public',
      error: { kind: 'permanent', code: 'parent_missing' },
    });
    expect(await whenDue(seeded)).toMatchObject({
      state: 'failed',
      state_reason: 'thread_incomplete',
    });
  });

  it('network rejects the sign-in', async () => {
    const seeded = await waiting();
    fake.script({ kind: 'fail', error: { kind: 'auth_revoked' }, at: 'before_public' });
    try {
      expect(await whenDue(seeded)).toMatchObject({
        state: 'blocked',
        state_reason: 'account_needs_reauth',
      });
      expect(await notices(seeded)).toEqual([
        { kind: 'destination.blocked', user_id: fixture.ownerUserId },
      ]);
    } finally {
      await owner.withActor(CLI, (trx) =>
        trx
          .updateTable('social_accounts')
          .set({ status: 'active' })
          .where('id', '=', seeded.accountId)
          .execute(),
      );
    }
  });

  it('restore quarantine', async () => {
    const seeded = await waiting();
    await setPaused(true);
    try {
      await makeDue(seeded);
      await owner.withActor(CLI, (trx) =>
        sql`update instance_state set paused_reason = 'restore_quarantine'`.execute(trx),
      );
      await sweepDue(deps);
      expect(await row(seeded)).toMatchObject({
        state: 'blocked',
        state_reason: 'restore_quarantine',
      });
      expect(await notices(seeded)).toEqual([
        { kind: 'destination.blocked', user_id: fixture.ownerUserId },
      ]);
    } finally {
      await setPaused(false);
    }
  });
});
