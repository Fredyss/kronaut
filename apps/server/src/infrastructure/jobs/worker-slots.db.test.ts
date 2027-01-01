import { randomUUID } from 'node:crypto';
import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase, withPool } from '@kronaut/db/testing';
import { run, type TaskList } from 'graphile-worker';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { CRON_TASKS } from './cron-tasks.ts';
import { enqueuePublish } from './destination-jobs.ts';
import { installJobQueue, SILENT_JOB_LOGGER } from './job-queue.ts';
import { JOBS, WORKER_CONCURRENCY } from './jobs.ts';
import {
  enqueueMediaCheck,
  enqueueMediaImport,
  enqueueMediaProcess,
  STORED_FILES_QUEUE,
} from './media-jobs.ts';
import { enqueueWorkspaceExport } from './workspace-jobs.ts';

let test: TestDatabase;
let owner: Database;
let app: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  app = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, owner);
});

afterAll(async () => {
  await app?.destroy();
  await owner?.destroy();
  await test?.stop();
});

const LONG = [
  JOBS.mediaProcess,
  JOBS.mediaImport,
  JOBS.workspaceExport,
  CRON_TASKS.mediaCheck,
] as const;

const job = () => ({ workspaceId: randomUUID(), id: randomUUID() });
const system = (fn: (trx: TenantDb) => Promise<unknown>) => app.withActor({ kind: 'system' }, fn);

it('a due post goes out while a video, an import, an export and a look at the files all run', async () => {
  const running: string[] = [];
  const { promise: released, resolve: release } = Promise.withResolvers<void>();
  const long = (name: string) => async () => {
    running.push(name);
    await released;
  };
  const taskList: TaskList = Object.fromEntries(LONG.map((name) => [name, long(name)]));
  let published = 0;
  taskList[JOBS.publish] = async () => {
    published += 1;
  };
  await system(async (trx) => {
    for (let n = 0; n < 2; n++) {
      await enqueueMediaProcess(trx, job());
      await enqueueMediaImport(trx, job());
      await enqueueWorkspaceExport(trx, job());
    }
    await enqueueMediaCheck(trx, { from: 'start' });
    await sql`select graphile_worker.add_job(${CRON_TASKS.mediaCheck}, queue_name := ${STORED_FILES_QUEUE})`.execute(
      trx,
    );
  });
  await withPool(test.appUrl, async (pgPool) => {
    const runner = await run({
      pgPool,
      concurrency: WORKER_CONCURRENCY,
      logger: SILENT_JOB_LOGGER,
      noHandleSignals: true,
      taskList,
    });
    try {
      await vi.waitFor(() => expect([...running].sort()).toEqual([...LONG].sort()), 10_000);
      await system((trx) => enqueuePublish(trx, job(), Temporal.Now.instant()));
      await vi.waitFor(() => expect(published).toBe(1), 10_000);
      expect(running).toHaveLength(LONG.length);
    } finally {
      release();
      await runner.stop();
    }
  });
});
