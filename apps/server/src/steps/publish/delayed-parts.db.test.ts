import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { reapLeases } from './sweeps.ts';
import {
  allowParts,
  approveByPerson,
  makeDue,
  minutesBetween,
  partStates,
  reply,
  row,
  waiting,
} from './testing/delayed.ts';
import {
  deps,
  fake,
  publish,
  queuedRunAt,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from './testing/harness.ts';
import { fakeVerifyDefaults, type Seeded } from './testing.ts';
import { runVerify } from './verify/verify.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-delayed-parts');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(() => {
  fake.configureChain({});
  fake.configure(fakeVerifyDefaults);
});

const SIX_HOURS = 360;

async function lateLimit(seeded: Seeded): Promise<number> {
  const { deadline_at: deadline } = await row(seeded);
  return Math.round(((deadline?.getTime() ?? 0) - Date.now()) / 60_000);
}

describe('a part with a delay', () => {
  it('waits its delay from the moment the main post is live, however late that was', async () => {
    allowParts();
    const seeded = await seed({ items: [reply('later', 30)] });
    await updateDestination(
      seeded,
      sql`run_at = now() - interval '10 minutes', scheduled_at = now() - interval '10 minutes'`,
    );
    await publish(seeded);
    const live = await row(seeded);
    expect(live).toMatchObject({ state: 'retry_wait', state_reason: 'part_waiting' });
    expect(live.attempt_count).toBe(0);
    expect(await minutesBetween(seeded, live.published_at)).toBe(30);
    expect(await lateLimit(seeded)).toBe(30 + SIX_HOURS);
    expect((await queuedRunAt(seeded))?.getTime()).toBe(live.run_at?.getTime());
  });

  it('is not sent before it is due, and finishes the post when it is', async () => {
    allowParts();
    const seeded = await waiting();
    const start = fake.calls.length;
    await publish(seeded);
    expect(fake.calls.length).toBe(start);
    await makeDue(seeded);
    await publish(seeded);
    expect(fake.calls.length).toBe(start + 1);
    expect((await row(seeded)).state).toBe('published');
    expect(await partStates(seeded)).toEqual(['confirmed', 'confirmed']);
  });

  it('leaves the channel free for other posts', async () => {
    allowParts();
    const seeded = await waiting();
    const other = await seed({ accountId: seeded.accountId });
    await publish(other);
    expect((await row(other)).state).toBe('published');
    expect((await row(seeded)).state).toBe('retry_wait');
  });

  it('counts from the main post when the reply before it is skipped with its own delay', async () => {
    allowParts({ threads: false });
    const seeded = await seed({
      items: [reply('skipped', 600), { role: 'comment', text: 'first', delayMinutes: 5 }],
    });
    await publish(seeded);
    expect(await partStates(seeded)).toEqual(['confirmed', 'skipped', 'pending']);
    expect(await minutesBetween(seeded, (await row(seeded)).published_at)).toBe(5);
  });
});

describe('the late limit of a part', () => {
  it('fails a waiting part that is more than six hours late', async () => {
    allowParts();
    const seeded = await waiting();
    const start = fake.calls.length;
    await makeDue(seeded, SIX_HOURS + 1);
    await publish(seeded);
    expect(fake.calls.length).toBe(start);
    expect(await row(seeded)).toMatchObject({ state: 'failed', state_reason: 'thread_incomplete' });
    expect(await partStates(seeded)).toEqual(['confirmed', 'failed']);
  });

  it('still sends a waiting part that is just inside it', async () => {
    allowParts();
    const seeded = await waiting();
    await makeDue(seeded, SIX_HOURS - 1);
    await publish(seeded);
    expect((await row(seeded)).state).toBe('published');
  });

  it('gives a part without a delay its own limit once a part before it had one', async () => {
    allowParts();
    const seeded = await seed({ items: [reply('later', 30), reply('right after')] });
    await publish(seeded);
    await makeDue(seeded, 300);
    await publish(seeded);
    expect(await row(seeded)).toMatchObject({ state: 'retry_wait', state_reason: 'chain_next' });
    expect(await lateLimit(seeded)).toBe(SIX_HOURS);
    await makeDue(seeded, SIX_HOURS + 1);
    await publish(seeded);
    expect(await row(seeded)).toMatchObject({ state: 'failed', state_reason: 'thread_incomplete' });
  });

  it('has none for a part before the first delay', async () => {
    allowParts();
    const seeded = await seed({ items: [reply('at once'), reply('later', 30)] });
    await publish(seeded);
    await updateDestination(seeded, sql`deadline_at = now() - interval '1 day'`);
    await publish(seeded);
    expect(await row(seeded)).toMatchObject({ state: 'retry_wait', state_reason: 'part_waiting' });
    expect(await lateLimit(seeded)).toBe(30 + SIX_HOURS);
  });

  it('ends the retries of a timed part, and keeps an untimed one trying', async () => {
    allowParts();
    const outcome = async (delayMinutes?: number) => {
      const seeded = await seed({ items: [reply('r', delayMinutes)] });
      await publish(seeded);
      await makeDue(seeded, SIX_HOURS - 1);
      fake.script({
        kind: 'fail',
        at: 'before_public',
        error: {
          kind: 'rate_limited',
          scope: 'account',
          resetAt: deps.now().add({ hours: 2 }),
        },
      });
      await publish(seeded);
      return await row(seeded);
    };
    expect(await outcome(30)).toMatchObject({ state: 'failed', state_reason: 'thread_incomplete' });
    expect((await outcome()).state).toBe('retry_wait');
  });

  it('is kept by a worker that died before it sent a timed part', async () => {
    allowParts();
    const interrupted = async (delayMinutes?: number) => {
      const seeded = await seed({ items: [reply('r', delayMinutes)] });
      await publish(seeded);
      await makeDue(seeded);
      await updateDestination(
        seeded,
        sql`state = 'publishing', version = version + 1, state_reason = null, lease_until = now() - interval '1 hour',
            claimed_attempt_id = gen_random_uuid(), attempt_count = 1,
            deadline_at = now() - interval '1 minute'`,
      );
      await reapLeases(deps);
      return await row(seeded);
    };
    expect(await interrupted(30)).toMatchObject({
      state: 'failed',
      state_reason: 'thread_incomplete',
    });
    expect((await interrupted()).state).toBe('retry_wait');
  });
});

describe('an unclear answer', () => {
  it('starts the delay only when a check finds the part before it live', async () => {
    allowParts();
    fake.configure({ mode: 'deterministic_id', windowMs: 3_600_000, poll: false });
    const seeded = await seed({ items: [reply('later', 30)] });
    fake.script({ kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' });
    await publish(seeded);
    await updateDestination(seeded, sql`run_at = now() - interval '1 second'`);
    fake.scriptVerify({ kind: 'found', remoteId: 'found-main' });
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    const live = await row(seeded);
    expect(live).toMatchObject({ state: 'retry_wait', state_reason: 'part_waiting' });
    expect(await minutesBetween(seeded, live.published_at)).toBe(30);
  });

  it('never repeats a waiting part whose send stays unclear', async () => {
    allowParts();
    const seeded = await waiting();
    await makeDue(seeded);
    fake.script({ kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' });
    await publish(seeded);
    expect((await row(seeded)).state).toBe('verifying');
    const start = fake.calls.length;
    await updateDestination(seeded, sql`run_at = now() - interval '1 second'`);
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    await publish(seeded);
    expect(fake.calls.length).toBe(start);
    expect((await row(seeded)).state).toBe('unconfirmed');
  });
});

describe('seven days after the main post', () => {
  async function restDueAfter(minutes: number, approved: boolean): Promise<Seeded> {
    allowParts();
    const seeded = await waiting();
    if (approved) await approveByPerson(seeded);
    await makeDue(seeded);
    await updateDestination(
      seeded,
      sql`published_at = run_at - make_interval(mins => ${minutes}),
          deadline_at = run_at + interval '6 hours'`,
    );
    await publish(seeded);
    return seeded;
  }
  const WEEK = 7 * 24 * 60;

  it('blocks a part that an approval no longer covers', async () => {
    const seeded = await restDueAfter(WEEK + 1, true);
    expect(await row(seeded)).toMatchObject({ state: 'blocked', state_reason: 'policy_denied' });
    expect(await partStates(seeded)).toEqual(['confirmed', 'pending']);
  });

  it('sends one that is due within them', async () => {
    expect((await row(await restDueAfter(WEEK, true))).state).toBe('published');
  });

  it('sets no limit when no person approved the post', async () => {
    expect((await row(await restDueAfter(WEEK + 1, false))).state).toBe('published');
  });
});
