import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createTestUser, provisionTestWorkspace } from '../../base/http/testing.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { registerSecretApp } from '../cli/provider-apps.ts';
import { runMetaLifecycle } from './lifecycle.ts';
import { statusText } from './status.ts';
import { insertRequest, readDeletionRequest } from './store.ts';
import { seedAccount } from './testing.ts';

const SYSTEM = { kind: 'system' } as const;
const logger = pino({ level: 'silent' });
const subjectKey = randomBytes(32);
let test: TestDatabase;
let db: Database;
let root: Database;
let operator: Database;
let broker: TestBroker;
let workspaceId: string;
const apps: Record<string, string> = {};

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  operator = createDatabase({ connectionString: test.operatorUrl });
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  for (const provider of ['facebook', 'instagram']) {
    const commands = { db: operator, keyring, logger };
    apps[provider] = await registerSecretApp(commands, provider, `${provider}-client`, 'secret');
  }
  broker = startTestBroker(test.brokerUrl, { keyring });
  workspaceId = await provisionTestWorkspace(db, await createTestUser(db, 'twice'), 'twice');
});

afterAll(async () => {
  await broker?.stop();
  await Promise.all([db?.destroy(), root?.destroy(), operator?.destroy()]);
  await test?.stop();
});

// Facebook names the person who connected the page, Instagram the account itself.
async function connect(provider: string, userId: string, page = ''): Promise<void> {
  const facebook = provider === 'facebook';
  await seedAccount(root, workspaceId, {
    label: `${provider}-${userId}${page}`,
    provider,
    appId: apps[provider] ?? '',
    accountId: facebook ? `page-of-${userId}${page}` : userId,
    subjectId: facebook ? userId : null,
  });
}

async function take(
  provider: string,
  userId: string,
  kind: 'deletion' | 'deauthorize' = 'deletion',
) {
  const signedRequest = `${randomBytes(8).toString('base64url')}.request`;
  const request = { provider, kind, signedRequest, userId, subjectKey };
  const { id, confirmation_code } = await db.withActor(SYSTEM, (trx) =>
    insertRequest(trx, request),
  );
  return { id, code: confirmation_code ?? '' };
}

function run(id: string): Promise<number | null> {
  return runMetaLifecycle({ db, broker: broker.client, logger }, id);
}

async function page(code: string): Promise<string> {
  const row = await db.withActor(SYSTEM, (trx) => readDeletionRequest(trx, code));
  const status = row === undefined ? null : { completedAt: row.completed_at, matched: row.matched };
  return statusText('en', status);
}

it.each(['facebook', 'instagram'])(
  'tells a person on %s who asks again what the first request deleted and what stays',
  async (provider) => {
    await connect(provider, 'ada');
    const first = await take(provider, 'ada');
    const second = await take(provider, 'ada');
    expect(await run(first.id)).toBe(1);
    expect(await page(second.code)).toBe(
      'Kronaut received your request and is deleting your data.',
    );
    expect(await run(second.id)).toBe(0);
    expect(await page(second.code)).toMatch(/^Done\. .* data of 1 channel\. The posts .* stay,/);
    expect(await page(second.code)).toBe(await page(first.code));
    const third = await take(provider, 'ada');
    expect(await run(third.id)).toBe(0);
    expect(await page(third.code)).toBe(await page(first.code));
  },
);

it('finds nothing for another person, or for one who asked only on another network', async () => {
  await connect('facebook', 'bea');
  const done = await take('facebook', 'bea');
  expect(await run(done.id)).toBe(1);
  for (const [provider, userId] of [
    ['facebook', 'cyd'],
    ['instagram', 'bea'],
  ] as const) {
    const { id, code } = await take(provider, userId);
    expect(await run(id)).toBe(0);
    expect(await page(code)).toMatch(/^Kronaut found no channel/);
  }
});

it('takes no removed app for a deletion', async () => {
  await connect('facebook', 'dan');
  const removed = await take('facebook', 'dan', 'deauthorize');
  expect(await run(removed.id)).toBe(1);
  await root.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('social_accounts')
      .set({ provider_subject_id: null })
      .where('provider_subject_id', '=', 'dan')
      .execute(),
  );
  const { id, code } = await take('facebook', 'dan');
  expect(await run(id)).toBe(0);
  expect(await page(code)).toMatch(/^Kronaut found no channel/);
});

it('shows what the last request before it deleted, and never what a later one did', async () => {
  const early = await take('facebook', 'eve');
  expect(await run(early.id)).toBe(0);
  await connect('facebook', 'eve', '1');
  await connect('facebook', 'eve', '2');
  expect(await run((await take('facebook', 'eve')).id)).toBe(2);
  await connect('facebook', 'eve', '3');
  expect(await run((await take('facebook', 'eve')).id)).toBe(1);
  const last = await take('facebook', 'eve');
  expect(await run(last.id)).toBe(0);
  expect(await page(last.code)).toMatch(/data of 1 channel\./);
  expect(await page(early.code)).toMatch(/^Kronaut found no channel/);
});

it('knows of a request that came first and was done last', async () => {
  await connect('instagram', 'fay');
  const [first, second] = [await take('instagram', 'fay'), await take('instagram', 'fay')];
  expect(await run(second.id)).toBe(1);
  expect(await run(first.id)).toBe(0);
  expect(await page(first.code)).toBe(await page(second.code));
});

it('keeps the own number of each of two requests that arrive together', async () => {
  await connect('facebook', 'gus', '1');
  await connect('facebook', 'gus', '2');
  const [first, second] = [await take('facebook', 'gus'), await take('facebook', 'gus')];
  expect(await run(first.id)).toBe(2);
  await connect('facebook', 'gus', '3');
  expect(await run(second.id)).toBe(1);
  expect(await page(first.code)).toMatch(/data of 2 channels\./);
  expect(await page(second.code)).toMatch(/data of 1 channel\./);
});
