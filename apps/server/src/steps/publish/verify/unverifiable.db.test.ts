import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { reapLeases } from '../sweeps.ts';
import { runPublish } from '../task.ts';
import {
  audits,
  deps,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  sends,
  startHarness,
  stopHarness,
  updateDestination,
  verifyRunAt,
  workspaceId,
} from '../testing/harness.ts';
import { fakeVerifyDefaults, type Seeded } from '../testing.ts';
import { runVerify } from './verify.ts';

let test: TestDatabase;
let seeded: Seeded;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-unverifiable');
});

beforeEach(async () => {
  fake.configure(fakeVerifyDefaults);
  seeded = await seed();
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

function destination() {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'resolution', 'remote_id'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

async function verify(broker = deps.broker): Promise<void> {
  await updateDestination(seeded, sql`run_at = now() - interval '1 second'`);
  await runVerify({ ...deps, broker }, { workspaceId, id: seeded.destinationId });
}

const silent = { call: async () => ({ kind: 'unknown' }) } as unknown as typeof deps.broker;

// The worker stops after the public step. The broker goes on until `finish`.
async function stoppedDuringSend(): Promise<() => void> {
  const stop = new AbortController();
  let finish: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  fake.script({
    kind: 'publish',
    remoteId: 'live-1',
    afterPublic: async () => {
      stop.abort(new Error('the worker stops'));
      await held;
    },
  });
  const job = { workspaceId, id: seeded.destinationId };
  await runPublish(deps, job, stop.signal);
  expect(await destination()).toMatchObject({ state: 'verifying' });
  return finish;
}

async function verifyPastTheWindow(): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update destination_sends set opened_at = now() - interval '11 minutes'
         where destination_id = ${seeded.destinationId}`.execute(trx),
  );
  await verify(silent);
}

describe('a send on a network that can’t be asked', () => {
  it('waits for the run that is still sending, and is published by its result', async () => {
    const checks = fake.checks.length;
    const finish = await stoppedDuringSend();
    await verify();
    expect(await destination()).toMatchObject({ state: 'verifying' });
    expect(await verifyRunAt(seeded)).toBeInstanceOf(Date);
    finish();
    await vi.waitFor(async () => expect((await sends(seeded))[0]?.state).toBe('confirmed'));
    await verify();
    expect(await destination()).toMatchObject({ state: 'published' });
    expect(fake.checks.length).toBe(checks);
  });

  it('asks a silent broker again, and gives the part to a person in the end', async () => {
    fake.script({ kind: 'fail', error: { kind: 'ambiguous' }, at: 'after_public' });
    await publish(seeded);
    await verify(silent);
    expect(await destination()).toMatchObject({ state: 'verifying' });
    await verifyPastTheWindow();
    expect(await destination()).toMatchObject({
      state: 'unconfirmed',
      state_reason: 'ambiguous_response',
    });
    expect((await audits(seeded)).map((a) => a.action)).toEqual(['destination.unconfirmed']);
  });

  it('is still published by a result that comes after that', async () => {
    fake.script({
      kind: 'publish',
      remoteId: 'r-late',
      afterPublic: async () => {
        await updateDestination(seeded, sql`lease_until = now() - interval '60 seconds'`);
        await reapLeases(deps);
        await verifyPastTheWindow();
        expect((await destination()).state).toBe('unconfirmed');
      },
    });
    await publish(seeded);
    expect(await destination()).toMatchObject({
      state: 'published',
      resolution: 'api',
      remote_id: 'r-late',
    });
  });
});
