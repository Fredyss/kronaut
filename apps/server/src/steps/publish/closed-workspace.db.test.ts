import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { reapLeases } from './sweeps.ts';
import { allowParts, partStates, reply } from './testing/delayed.ts';
import {
  audits,
  CLI,
  deps,
  fake,
  owner,
  publish,
  queuedRunAt,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  strand,
  updateDestination,
  workspaceId,
} from './testing/harness.ts';
import type { Seeded } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-closed');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(() => setClosed(false));

async function setClosed(closed: boolean): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    closed
      ? sql`update workspaces set deletion_requested_at = now() where id = ${workspaceId}`.execute(
          trx,
        )
      : sql`update workspaces set deletion_requested_at = null where id = ${workspaceId}`.execute(
          trx,
        ),
  );
}

function destination(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'lease_until'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

const CANCELED = { state: 'canceled', state_reason: 'workspace_deleted' };

describe('a post of a closed workspace', () => {
  it('is canceled by the job that comes to send it', async () => {
    const seeded = await seed();
    const calls = fake.calls.length;
    await setClosed(true);
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject(CANCELED);
    expect(fake.calls).toHaveLength(calls);
    expect(await audits(seeded)).toMatchObject([
      { action: 'destination.canceled', error_code: 'workspace_deleted', actor_kind: 'system' },
    ]);
  });

  it('stays blocked for a person when a restore holds it', async () => {
    const seeded = await seed();
    const calls = fake.calls.length;
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ restore_held: true })
        .where('id', '=', seeded.destinationId)
        .execute(),
    );
    await setClosed(true);
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'blocked',
      state_reason: 'restore_quarantine',
    });
    expect(fake.calls).toHaveLength(calls);
  });

  it('sends no later part when the workspace closes while the first one goes out', async () => {
    allowParts();
    const seeded = await seed({ items: [reply('later', 30)] });
    fake.script({
      kind: 'publish',
      afterPublic: async () => {
        await setClosed(true);
        await updateDestination(seeded, sql`cancel_requested_at = now()`);
      },
    });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject(CANCELED);
    expect(await partStates(seeded)).toEqual(['confirmed', 'skipped']);
  });

  it('is canceled when the workspace closes after the claim has looked', async () => {
    const seeded = await seed();
    const calls = fake.calls.length;
    const publishing = await owner.withActor(CLI, async (trx) => {
      await sql`lock table provider_apps in access exclusive mode`.execute(trx);
      const run = publish(seeded);
      await vi.waitFor(async () => {
        const { rows } = await sql`
          select 1 from pg_locks where relation = 'provider_apps'::regclass and not granted`.execute(
          trx,
        );
        expect(rows).toHaveLength(1);
      });
      await sql`update workspaces set deletion_requested_at = now() where id = ${workspaceId}`.execute(
        trx,
      );
      return { run };
    });
    await publishing.run;
    expect(await destination(seeded)).toMatchObject(CANCELED);
    expect(fake.calls).toHaveLength(calls);
  });

  it('does not go out when the workspace closes just before the public step', async () => {
    const seeded = await seed();
    fake.script({ kind: 'publish', beforePublic: () => setClosed(true) });
    await publish(seeded);
    expect(fake.calls.at(-1)?.events).toEqual(['upload', 'refused']);
    expect(await destination(seeded)).toMatchObject(CANCELED);
  });

  it('is recorded as published when it was out already', async () => {
    const seeded = await seed();
    fake.script({
      kind: 'publish',
      afterPublic: async () => {
        await setClosed(true);
        await updateDestination(seeded, sql`cancel_requested_at = now()`);
      },
    });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({ state: 'published' });
  });

  it('is not tried again after a failure', async () => {
    const seeded = await seed();
    fake.script({
      kind: 'fail',
      error: { kind: 'transient' },
      at: 'before_public',
      beforePublic: async () => {
        await setClosed(true);
        await updateDestination(seeded, sql`cancel_requested_at = now()`);
      },
    });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject(CANCELED);
    expect(await queuedRunAt(seeded)).toBeUndefined();
  });

  it('is canceled by the reaper when its worker died before sending', async () => {
    const seeded = await seed();
    await strand(seeded);
    await setClosed(true);
    await updateDestination(seeded, sql`cancel_requested_at = now()`);
    expect(await reapLeases(deps)).toMatch(/canceled=1/);
    expect(await destination(seeded)).toMatchObject({ ...CANCELED, lease_until: null });
  });

  it('is still checked when its worker died after sending', async () => {
    const seeded = await seed();
    await strand(seeded, { sent: true });
    await setClosed(true);
    await updateDestination(seeded, sql`cancel_requested_at = now()`);
    await reapLeases(deps);
    expect((await destination(seeded)).state).toBe('verifying');
  });
});
