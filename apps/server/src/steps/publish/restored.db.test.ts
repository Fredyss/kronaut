import { randomUUID } from 'node:crypto';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { insertSend } from '../../records/sends/testing.ts';
import { markRestored } from '../../testing/restore.ts';
import { reapLeases, reconcile, sweepDue } from './sweeps.ts';
import {
  audits,
  CLI,
  db,
  deps,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  setPaused,
  startHarness,
  stopHarness,
  strand,
  updateDestination,
  workspaceId,
} from './testing/harness.ts';
import { fakeManifest, fakeVerifyDefaults, type Seeded } from './testing.ts';
import { runVerify } from './verify/verify.ts';

const HELD = { state: 'blocked', state_reason: 'restore_quarantine', restore_held: true };
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-restored');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(() => {
  fake.configureChain({});
  fake.configure(fakeVerifyDefaults);
});

async function instanceId(): Promise<string> {
  const { instance_id } = await owner.withActor(CLI, (trx) =>
    trx.selectFrom('instance_state').select('instance_id').executeTakeFirstOrThrow(),
  );
  return instance_id;
}

async function release(id: string): Promise<void> {
  const operator = createDatabase({ connectionString: test.operatorUrl });
  try {
    await operator.withActor(CLI, (trx) =>
      sql`select instance_release(${id}::uuid, ${process.versions.tz})`.execute(trx),
    );
  } finally {
    await operator.destroy();
  }
}

async function restoredAndReleased(): Promise<void> {
  await markRestored(db, test.operatorUrl);
  await release(await instanceId());
}

function destination(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'restore_held'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

async function confirmation(seeded: Seeded): Promise<string | null> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select('resend_send_id')
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
  return row.resend_send_id;
}

const makeDue = (seeded: Seeded) =>
  updateDestination(seeded, sql`run_at = now() - interval '1 second'`);

async function sendsOf(seeded: Seeded): Promise<number> {
  const before = fake.calls.length;
  await makeDue(seeded);
  await publish(seeded);
  return fake.calls.length - before;
}

async function threadInDoubt(): Promise<Seeded> {
  const media = fakeManifest.postTypes[0]?.media;
  if (media === undefined) throw new Error('the fake provider has no post type');
  fake.configureChain({ thread: { maxItems: 10, media } });
  fake.configure({ mode: 'deterministic_id', windowMs: 3_600_000, poll: false });
  const seeded = await seed({
    items: [
      { role: 'thread', text: 'reply 1' },
      { role: 'thread', text: 'reply 2' },
    ],
  });
  fake.script(
    { kind: 'publish', remoteId: 'r0' },
    { kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' },
  );
  await publish(seeded);
  await publish(seeded);
  expect(await destination(seeded)).toMatchObject({ state: 'verifying' });
  return seeded;
}

describe('RES-02 what a backup had in flight or past due, after the release', () => {
  it('holds a past-due post when the release came before the sweep', async () => {
    const seeded = await seed();
    await restoredAndReleased();
    expect(await sweepDue(deps)).toMatch(/^quarantined=0 /);
    expect(await sendsOf(seeded)).toBe(0);
    expect(await destination(seeded)).toEqual(HELD);
    expect(await audits(seeded)).toMatchObject([
      { action: 'destination.blocked', error_code: 'restore_quarantine' },
    ]);
  });

  it('sends a post that comes due after the release', async () => {
    const seeded = await seed();
    await updateDestination(seeded, sql`run_at = now() + interval '1 hour'`);
    await restoredAndReleased();
    fake.script({ kind: 'publish', remoteId: 'r-later' });
    expect(await sendsOf(seeded)).toBe(1);
    expect(await destination(seeded)).toMatchObject({ state: 'published' });
  });

  async function inDoubt(due: string) {
    const seeded = await seed();
    await updateDestination(seeded, sql`run_at = now() + ${due}::interval`);
    const sendId = await owner.withActor(SYSTEM, (trx) =>
      insertSend(trx, seeded.destinationId, { state: 'open' }),
    );
    const confirm = () => updateDestination(seeded, sql`resend_send_id = ${sendId}::uuid`);
    return { seeded, sendId, confirm };
  }

  it('sends again what a person confirmed after the restore', async () => {
    const { seeded, sendId, confirm } = await inDoubt('1 hour');
    await markRestored(db, test.operatorUrl);
    await confirm();
    await release(await instanceId());
    expect(await confirmation(seeded)).toBe(sendId);
    fake.script({ kind: 'publish', remoteId: 'r-again' });
    expect(await sendsOf(seeded)).toBe(1);
  });

  it('sends nothing on a confirmation from before the restore', async () => {
    const { seeded, confirm } = await inDoubt('1 hour');
    await confirm();
    await restoredAndReleased();
    expect(await confirmation(seeded)).toBeNull();
    expect(await sendsOf(seeded)).toBe(0);
  });

  it('asks again for what came due before the release', async () => {
    const { seeded, confirm } = await inDoubt('-1 second');
    await markRestored(db, test.operatorUrl);
    await confirm();
    await release(await instanceId());
    expect(await sendsOf(seeded)).toBe(0);
    expect(await destination(seeded)).toEqual(HELD);
    expect(await confirmation(seeded)).toBeNull();
  });

  it("sends a past-due post after an operator's own pause", async () => {
    const seeded = await seed();
    await setPaused(true);
    await release(await instanceId());
    fake.script({ kind: 'publish', remoteId: 'r-operator' });
    expect(await sendsOf(seeded)).toBe(1);
  });

  it.each([
    ['that never started under its new id', false],
    ["made during an operator's pause", true],
  ])('holds a past-due post of a copy %s', async (_, paused) => {
    const seeded = await seed();
    await makeDue(seeded);
    await setPaused(true);
    if (!paused) await setPaused(false);
    const id = randomUUID();
    await release(id);
    expect(await sendsOf(seeded)).toBe(0);
    await release(id);
    expect(await sendsOf(seeded)).toBe(0);
    expect(await destination(seeded)).toEqual(HELD);
  });

  it.each([
    ['found', { kind: 'found', remoteId: 'r1' }],
    ['absent', { kind: 'absent' }],
  ] as const)('sends no further part of a thread whose check says %s', async (_, answer) => {
    const seeded = await threadInDoubt();
    await restoredAndReleased();
    await reconcile(deps);
    fake.scriptVerify(answer);
    await makeDue(seeded);
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    expect(await destination(seeded)).toMatchObject({ state: 'retry_wait', restore_held: true });
    expect(await sendsOf(seeded)).toBe(0);
    expect(await destination(seeded)).toEqual(HELD);
  });

  it.each([
    ['a first attempt', {}, sql`cancel_requested_at = null`],
    ['the last attempt', { attemptCount: 99 }, sql`cancel_requested_at = null`],
    ['a requested cancel', {}, sql`cancel_requested_at = now()`],
  ])('holds a post that was being sent, on %s', async (_, options, set) => {
    const seeded = await seed();
    await strand(seeded, options);
    await updateDestination(seeded, set);
    await restoredAndReleased();
    expect(await reapLeases(deps)).toContain('held=1');
    expect(await destination(seeded)).toEqual(HELD);
  });

  it.each([
    ['take it back to draft', sql`state = 'draft', version = version + 1`, /only a person settles/],
    ['cancel it', sql`state = 'canceled', version = version + 1`, /only a person settles/],
    ['clear the mark', sql`restore_held = false`, /stays held until it is settled/],
  ])('lets no agent %s in the database', async (_, set, refusal) => {
    const seeded = await seed();
    await restoredAndReleased();
    const moved = owner.withActor({ kind: 'grant', id: randomUUID() }, (trx) =>
      sql`update post_destinations set ${set} where id = ${seeded.destinationId}::uuid`.execute(
        trx,
      ),
    );
    await expect(moved).rejects.toThrow(refusal);
  });

  it('marks nothing but through a release', async () => {
    const seeded = await seed();
    const marked = updateDestination(seeded, sql`restore_held = true`);
    await expect(marked).rejects.toThrow(/only a release after a restore/);
  });

  it("fences a copy made during an operator's pause under its new id", async () => {
    await setPaused(true);
    const reason = async (id: string) => {
      await owner.withActor(CLI, (trx) => sql`select instance_fence(${id}::uuid)`.execute(trx));
      const row = await owner.withActor(CLI, (trx) =>
        trx.selectFrom('instance_state').select('paused_reason').executeTakeFirstOrThrow(),
      );
      return row.paused_reason;
    };
    expect(await reason(await instanceId())).toBe('operator');
    expect(await reason(randomUUID())).toBe('instance_id_mismatch');
    await release(await instanceId());
  });

  it.each([
    ['due within a day', '20 hours', '2000a', true],
    ['due later', '30 hours', '2000a', false],
    ['timed by the same zone rules', '20 hours', process.versions.tz ?? '', false],
  ])('holds a post whose zone rules changed since the backup: %s', async (_, due, tzdb, held) => {
    const seeded = await seed();
    await updateDestination(
      seeded,
      sql`run_at = now() + ${due}::interval, scheduled_at = now() + ${due}::interval,
          scheduled_local = now()::timestamp, scheduled_tz = 'Europe/Bratislava', tz_resolution = 'exact',
          deadline_at = now() + interval '3 days', tzdb_version = ${tzdb}`,
    );
    await restoredAndReleased();
    expect(await destination(seeded)).toMatchObject({ state: 'scheduled', restore_held: held });
    await sweepDue(deps);
    expect(await destination(seeded)).toMatchObject(held ? HELD : { state: 'scheduled' });
  });

  it('leaves the open parts of a live post, whose time no zone rule moves', async () => {
    const seeded = await seed();
    await updateDestination(
      seeded,
      sql`published_at = now(), run_at = now() + interval '20 hours', tzdb_version = '2000a'`,
    );
    await restoredAndReleased();
    expect(await destination(seeded)).toMatchObject({ state: 'scheduled', restore_held: false });
  });

  it('marks what the sweep had already blocked', async () => {
    const seeded = await seed();
    await markRestored(db, test.operatorUrl);
    expect(await sweepDue(deps)).not.toMatch(/^quarantined=0 /);
    await release(await instanceId());
    expect(await destination(seeded)).toEqual(HELD);
  });
});
