import { randomBytes, randomUUID } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { BrokerClient } from '../../base/broker/client.ts';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { runMetaLifecycle } from './lifecycle.ts';

const SYSTEM = { kind: 'system' } as const;
const logger = pino({ level: 'silent' });
let test: TestDatabase;
let db: Database;
let broker: TestBroker;

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  broker = startTestBroker(test.brokerUrl, { keyring });
});

afterAll(async () => {
  await broker?.stop();
  await db?.destroy();
  await test?.stop();
});

async function requestRow(id: string) {
  return await db.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('meta_lifecycle_requests')
      .select(['completed_at', 'subject_id'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
}

it('keeps a request open while one workspace fails, and still serves the others', async () => {
  const userId = await createTestUser(db, 'meta');
  const broken = await provisionTestWorkspace(db, userId, 'broken');
  const other = await provisionTestWorkspace(db, userId, 'other');
  const id = randomUUID();
  await db.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('meta_lifecycle_requests')
      .values({
        id,
        provider: 'facebook',
        kind: 'deauthorize',
        subject_id: '42',
        request_hash: randomBytes(32),
        subject_hmac: randomBytes(32),
      })
      .execute(),
  );
  const served: string[] = [];
  const failing: BrokerClient = {
    async call(name, input) {
      const workspaceId = 'workspaceId' in input ? input.workspaceId : '';
      if (workspaceId === broken) return { kind: 'unknown' };
      served.push(workspaceId);
      return await broker.client.call(name, input);
    },
  };
  await expect(runMetaLifecycle({ db, broker: failing, logger }, id)).rejects.toThrow(
    '1 workspaces',
  );
  expect(served).toContain(other);
  expect(await requestRow(id)).toEqual({ completed_at: null, subject_id: '42' });
  expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(0);
  expect((await requestRow(id)).subject_id).toBeNull();
});
