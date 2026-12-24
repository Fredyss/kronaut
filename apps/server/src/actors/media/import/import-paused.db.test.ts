import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import pino from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { pauseGrants } from '../../../testing/restore.ts';
import { type MediaDb, stagingUnder, startMediaDb } from '../testing/db.ts';
import { importDeps, importRow, scriptedHttp, startImport } from '../testing/import.ts';
import { runMediaImport } from './import.ts';

let test: TestDatabase;
let fx: MediaDb;
let owner: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'import-paused', { staging: stagingUnder });
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
});

afterAll(async () => {
  await owner?.destroy();
  await fx?.stop();
  await test?.stop();
});

it('RES-01 fetches nothing for a key that a restore paused', async () => {
  const grant = await fx.grant(fx.a, ['media:write', 'media:read']);
  const { job } = await startImport(fx, fx.a, { auth: grant.auth });
  await pauseGrants(owner);
  const http = scriptedHttp();
  expect(await runMediaImport(importDeps(fx, http, pino({ level: 'silent' })), job)).toBe('failed');
  expect(http.urls).toEqual([]);
  expect(await importRow(fx.db, job)).toMatchObject({ state: 'failed', error: 'stalled' });
});
