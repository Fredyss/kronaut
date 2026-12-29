import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { BrokerInput } from '../../base/broker/actions.ts';
import { type BrokerClient, createBrokerClient, inProcess } from '../../base/broker/client.ts';
import { createDispatch } from '../../base/broker/dispatch.ts';
import {
  CLI,
  call,
  keyring,
  owner,
  ownerAuth,
  ownerId,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { shortenerServer } from '../../records/short-links/testing.ts';
import { brokerHandlers } from '../../start-broker.ts';

const KEY = 'kutt_CANARY_stored_71aa';
const server = shortenerServer();
const logger = pino({ level: 'silent' });
let test: TestDatabase;
let db: Database;
let broker: BrokerClient;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, undefined, server);
  db = createDatabase({ connectionString: test.brokerUrl });
  const handlers = brokerHandlers({ db, keyring, logger, shortenerHttp: server });
  broker = createBrokerClient(inProcess(createDispatch(handlers, logger)));
});

afterAll(async () => {
  await db?.destroy();
  await stopPosts();
  await test?.stop();
});

afterEach(async () => {
  server.reset();
  await owner.withActor(CLI, (trx) => trx.deleteFrom('link_shorteners').execute());
});

function stored() {
  return owner.withActor(CLI, (trx) => trx.selectFrom('link_shorteners').selectAll().execute());
}

async function connected(): Promise<BrokerInput<'shortener.save'>> {
  server.reply({ body: {} });
  const body = { provider: 'kutt', baseUrl: 'https://kutt.to', apiKey: KEY };
  expect((await call('POST', 'link-shortener', ownerAuth, body)).status).toBe(201);
  server.reset();
  const [row] = await stored();
  if (row === undefined) throw new Error('expected a shortener');
  return {
    workspaceId,
    provider: 'kutt',
    baseUrl: 'https://kutt.to',
    domain: null,
    apiKey: null,
    replaces: { id: row.id, updatedAt: row.updated_at.toISOString() },
    who: { userId: ownerId, requestId: 'req-test' },
  };
}

function check({ who: _who, ...input }: BrokerInput<'shortener.save'>) {
  return broker.call('shortener.check', input);
}

function result(value: string) {
  return { kind: 'answer', answer: { result: value } };
}

describe('a misbehaving app', () => {
  it('never gets the stored key sent to another address, or saved beside one', async () => {
    const saved = await connected();
    const before = await stored();
    const moved = { ...saved, baseUrl: 'https://evil.example.test' };
    expect(await check(moved)).toEqual(result('key_required'));
    expect(await broker.call('shortener.save', moved)).toEqual(result('key_required'));
    const other = { ...saved, provider: 'dub' as const, baseUrl: 'https://api.dub.co' };
    expect(await check(other)).toEqual(result('changed'));
    expect(await broker.call('shortener.save', other)).toEqual(result('changed'));
    expect(server.calls).toEqual([]);
    expect(await stored()).toEqual(before);
  });

  it('is refused for an address the shortener can never have', async () => {
    const saved = await connected();
    const refused = { kind: 'refused', reason: 'invalid_request' };
    for (const baseUrl of ['http://kutt.to', 'https://kutt.it', 'https://user:pw@kutt.to']) {
      const input = { ...saved, baseUrl, apiKey: KEY };
      expect(await check(input)).toEqual(refused);
      expect(await broker.call('shortener.save', input)).toEqual(refused);
    }
    expect(server.calls).toEqual([]);
  });

  it('saves nothing over a shortener that changed or that it did not name', async () => {
    const saved = await connected();
    const stale = { id: saved.replaces?.id ?? '', updatedAt: '2026-01-01T00:00:00.000Z' };
    const input = { ...saved, domain: 'go.example.test' };
    expect(await broker.call('shortener.save', { ...input, replaces: stale })).toEqual(
      result('changed'),
    );
    expect(await broker.call('shortener.save', { ...input, apiKey: KEY, replaces: null })).toEqual(
      result('exists'),
    );
    expect(await stored()).toMatchObject([{ domain: null }]);
  });
});

describe('rights during the check', () => {
  it("doesn't save when the person lost the right to change settings meanwhile", async () => {
    const setRole = (role: string) =>
      owner.withActor(CLI, (trx) =>
        trx
          .updateTable('memberships')
          .set({ role })
          .where('workspace_id', '=', workspaceId)
          .where('user_id', '=', ownerId)
          .execute(),
      );
    server.reply({
      body: [],
      before: async () => {
        await setRole('viewer');
      },
    });
    try {
      const body = { provider: 'dub', apiKey: KEY };
      expect((await call('POST', 'link-shortener', ownerAuth, body)).status).toBe(403);
    } finally {
      await setRole('owner');
    }
    expect(await stored()).toEqual([]);
  });
});
