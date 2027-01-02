import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { pauseGrants } from '../../../testing/restore.ts';
import { type MediaDb, stagingUnder, startMediaDb } from '../testing/db.ts';
import { importDeps, importRow, LINK, scriptedHttp, startImport } from '../testing/import.ts';
import { runMediaImport } from './import.ts';

let test: TestDatabase;
let fx: MediaDb;
let owner: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'import-key', { staging: stagingUnder });
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
});

afterAll(async () => {
  await owner?.destroy();
  await fx?.stop();
  await test?.stop();
});

async function endGrant(id: string, change: 'revoked_at' | 'expires_at'): Promise<void> {
  await owner.withActor({ kind: 'cli' }, (trx) =>
    trx
      .updateTable('access_grants')
      .set({ [change]: sql<Date>`now() - interval '1 second'` })
      .where('id', '=', id)
      .execute(),
  );
}

async function importAfter(change: (grantId: string) => Promise<void>) {
  const grant = await fx.grant(fx.a, ['media:write', 'media:read']);
  const { job } = await startImport(fx, fx.a, { auth: grant.auth });
  await change(grant.id);
  const http = scriptedHttp({ status: 404 });
  const outcome = await runMediaImport(importDeps(fx, http, pino({ level: 'silent' })), job);
  return { outcome, urls: http.urls, row: await importRow(fx.db, job) };
}

it.each([
  ['a restore paused', () => pauseGrants(owner)],
  ['was revoked', (id: string) => endGrant(id, 'revoked_at')],
  ['has expired', (id: string) => endGrant(id, 'expires_at')],
])('RES-01 fetches nothing for a key that %s', async (_, change) => {
  const { outcome, urls, row } = await importAfter(change);
  expect(outcome).toBe('failed');
  expect(urls).toEqual([]);
  expect(row).toMatchObject({ state: 'failed', error: 'stalled' });
});

it('fetches for a key that may still act', async () => {
  const { urls, row } = await importAfter(async () => undefined);
  expect(urls).toEqual([LINK]);
  expect(row).toMatchObject({ state: 'failed', error: 'fetch_failed' });
});
