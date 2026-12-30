import { randomBytes, randomUUID } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';

const CLI = { kind: 'cli' } as const;
let test: TestDatabase;
let db: Database;
let owner: Database;
let broker: TestBroker;
let userId: string;
let workspaceId: string;
let accountId: string;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  owner = createDatabase({ connectionString: test.ownerUrl });
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  broker = startTestBroker(test.brokerUrl, { keyring });
  userId = await createTestUser(db, 'end');
});

afterAll(async () => {
  await broker?.stop();
  await db?.destroy();
  await owner?.destroy();
  await test?.stop();
});

beforeEach(async () => {
  workspaceId = await provisionTestWorkspace(db, userId, `end-${++count}`);
  accountId = randomUUID();
  await owner.withActor(CLI, async (trx) => {
    await sql`
      with app as (
        insert into provider_apps (provider, client_id) values ('x_com', ${randomUUID()}) returning id)
      insert into social_accounts
        (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind, display_name)
      select ${workspaceId}, ${accountId}, 'x_com', id, ${randomUUID()}, 'profile', 'H' from app
    `.execute(trx);
  });
});

async function closedFor(hours: number): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`
      update workspaces set deletion_requested_at = clock_timestamp() - make_interval(hours => ${hours})
       where id = ${workspaceId}`.execute(trx);
  });
}

async function end(channel = accountId): Promise<unknown> {
  const correlationId = randomUUID();
  const input = { workspaceId, accountId: channel, correlationId };
  return await broker.client.call('channel.end', input);
}

const answer = (result: string) => ({ kind: 'answer', answer: { result } });

async function status(): Promise<string | undefined> {
  const { rows } = await owner.withActor(CLI, (trx) =>
    sql<{ status: string }>`select status from social_accounts where id = ${accountId}`.execute(
      trx,
    ),
  );
  return rows[0]?.status;
}

it('leaves the channel of an open workspace alone', async () => {
  expect(await end()).toEqual(answer('not_due'));
  expect(await status()).toBe('active');
});

it('leaves the channel alone while the deletion can still be undone', async () => {
  await closedFor(167);
  expect(await end()).toEqual(answer('not_due'));
  expect(await status()).toBe('active');
});

it('ends the channel once after the 7 days', async () => {
  await closedFor(169);
  expect(await end()).toEqual(answer('ended'));
  expect(await status()).toBe('disconnected');
  expect(await end()).toEqual(answer('already'));
});

it('has nothing to end for a channel that is not in the workspace', async () => {
  await closedFor(169);
  expect(await end(randomUUID())).toEqual(answer('already'));
});
