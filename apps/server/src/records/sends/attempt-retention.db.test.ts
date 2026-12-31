import { randomUUID } from 'node:crypto';
import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { idleCronDeps } from '../../actors/media/testing/db.ts';
import { cronTaskList } from '../../cron.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import {
  deps,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  strand,
  updateDestination,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import { ATTEMPT_RETENTION_DAYS, purgeAttempts } from './attempt-retention.ts';

const KEEP = ATTEMPT_RETENTION_DAYS - 1;
const DROP = ATTEMPT_RETENTION_DAYS + 1;
const logger = pino({ level: 'silent' });

let test: TestDatabase;
let seeded: Seeded;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-attempt-retention');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

beforeEach(async () => {
  await owner.withActor(SYSTEM, (trx) => trx.deleteFrom('publish_attempts').execute());
  seeded = await seed();
});

// Attempts that ended so many days ago, numbered from 11 on.
async function attempts(ages: readonly number[], outcome = 'rate_limited'): Promise<void> {
  const rows = ages.map((age, index) => ({
    workspace_id: workspaceId,
    id: randomUUID(),
    destination_id: seeded.destinationId,
    attempt_no: 11 + index,
    kind: 'publish',
    worker_id: 'w',
    post_version: 1,
    outcome,
    finished_at: sql<Date>`now() - make_interval(days => ${age})`,
  }));
  await owner.withActor(SYSTEM, (trx) => trx.insertInto('publish_attempts').values(rows).execute());
}

async function left(): Promise<number[]> {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('publish_attempts')
      .select('attempt_no')
      .where('destination_id', '=', seeded.destinationId)
      .orderBy('attempt_no')
      .execute(),
  );
  return rows.map((row) => row.attempt_no);
}

const purge = async (batch?: number) =>
  JSON.parse(await purgeAttempts({ db: deps.db, logger }, batch));

async function publishNow(): Promise<void> {
  fake.script({ kind: 'publish', remoteId: 'r-1' });
  await publish(seeded);
}

it('deletes attempts that ended more than 180 days ago, as a daily task', async () => {
  await publishNow();
  await attempts([DROP, KEEP, DROP, 0]);
  const tasks = cronTaskList(deps.db, logger, { ...deps, ...idleCronDeps() });
  await tasks[CRON_TASKS.attemptRetention]?.({}, {} as JobHelpers);
  expect(await left()).toEqual([1, 12, 14]);
  const run = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('cron_runs')
      .select(['outcome', 'detail'])
      .where('task', '=', CRON_TASKS.attemptRetention)
      .executeTakeFirstOrThrow(),
  );
  expect(run.outcome).toBe('ok');
  expect(JSON.parse(run.detail ?? '')).toEqual({ workspaces: 1, attempts: 2, failed: 0 });
});

it('goes on after a full batch', async () => {
  await publishNow();
  await attempts([DROP, DROP, DROP, DROP, DROP]);
  expect(await purge(2)).toEqual({ workspaces: 1, attempts: 5, failed: 0 });
  expect(await left()).toEqual([1]);
});

const failing = (error: ProviderError, at: 'before_public' | 'after_public') => async () => {
  fake.script({ kind: 'fail', at, error });
  await publish(seeded);
};

it.each([
  ['verifying', failing({ kind: 'ambiguous' }, 'after_public')],
  ['retry_wait', failing({ kind: 'transient' }, 'before_public')],
  ['publishing', () => strand(seeded)],
])('keeps the attempts of a post on its way: %s', async (state, reach) => {
  await reach();
  const found = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select('state')
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
  expect(found).toEqual({ state });
  await attempts([DROP]);
  expect(await purge()).toMatchObject({ attempts: 0 });
  expect(await left()).toEqual([1, 11]);
});

it('visits a closed workspace too', async () => {
  await publishNow();
  await attempts([DROP]);
  const close = (at: ReturnType<typeof sql>) =>
    owner.withActor(SYSTEM, (trx) =>
      sql`update workspaces set deletion_requested_at = ${at} where id = ${workspaceId}`.execute(
        trx,
      ),
    );
  await close(sql`now()`);
  try {
    expect(await purge()).toMatchObject({ workspaces: 1, attempts: 1 });
  } finally {
    await close(sql`null`);
  }
});

it('keeps a permanent failure only while it ends a consent', async () => {
  await updateDestination(seeded, sql`state = 'canceled', version = version + 1`);
  await attempts([DROP], 'permanent');
  await consent(DROP + 1);
  expect(await purge()).toMatchObject({ attempts: 0 });
  await owner.withActor(SYSTEM, (trx) => trx.deleteFrom('destination_consents').execute());
  await consent(1);
  expect(await purge()).toMatchObject({ attempts: 1 });
});

it('deletes any other failure after a consent', async () => {
  await updateDestination(seeded, sql`state = 'canceled', version = version + 1`);
  await attempts([DROP]);
  await consent(DROP + 1);
  expect(await purge()).toMatchObject({ attempts: 1 });
});

// Straight into the table, since only the acting person can give one.
async function consent(age: number): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`insert into destination_consents
          (workspace_id, destination_id, content_hash, content_hash_v, settings, via, user_id, created_at)
        select ${workspaceId}, ${seeded.destinationId}, sha256('x'::bytea), 1, '{}', 'schedule', id,
               now() - make_interval(days => ${age})
          from users limit 1`.execute(trx);
  });
}
