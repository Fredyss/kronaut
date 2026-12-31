import { randomBytes, randomUUID } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestUser } from '../../base/http/testing.ts';
import { codeOfSecret } from '../../identity/auth/second-factor/testing.ts';
import { stepAt } from '../../identity/auth/second-factor/totp.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';

const CLI = { kind: 'cli' } as const;
const NOW = Temporal.Now.instant();
const NONE = { kind: 'answer', answer: { step: null } };
const lines: string[] = [];

let test: TestDatabase;
let owner: Database;
let db: Database;
let broker: TestBroker;
let people = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  broker = startTestBroker(test.brokerUrl, {
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    logger: pino({ level: 'debug' }, { write: (line: string) => lines.push(line) }),
    now: () => NOW,
  });
});

afterAll(async () => {
  await broker?.stop();
  await Promise.all([db?.destroy(), owner?.destroy()]);
  await test?.stop();
});

async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

async function started() {
  const userId = await createTestUser(db, `seeded-${++people}`);
  const outcome = await broker.client.call('totp.start', { userId });
  if (outcome.kind !== 'answer') throw new Error(`the broker answered ${outcome.kind}`);
  return { userId, ...outcome.answer };
}

const seedsOf = (userId: string) =>
  rows(sql<{ id: string }>`select id from user_totp_seeds where user_id = ${userId} order by id`);

describe('the secrets of authenticator apps in the broker (AUTH-06)', () => {
  it('makes a secret, keeps it sealed and finds the step of its codes', async () => {
    const { userId, seedId, secret } = await started();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(await seedsOf(userId)).toEqual([{ id: seedId }]);
    const check = (code: string) => broker.client.call('totp.check', { userId, seedId, code });
    const code = codeOfSecret(secret, NOW);
    expect(await check(code)).toEqual({ kind: 'answer', answer: { step: stepAt(NOW) } });
    expect(await check(codeOfSecret(secret, NOW, 1))).toMatchObject({
      answer: { step: stepAt(NOW) + 1 },
    });
    expect(await check(codeOfSecret(secret, NOW, 2))).toEqual(NONE);
    expect(await check('x'.repeat(64))).toEqual(NONE);
    const stored = JSON.stringify(await rows(sql`select * from user_totp_seeds, users`));
    for (const canary of [secret, code]) {
      expect(lines.join('')).not.toContain(canary);
      expect(stored).not.toContain(canary);
    }
  });

  it('knows a secret only together with its person', async () => {
    const mine = await started();
    const theirs = await started();
    const code = codeOfSecret(theirs.secret, NOW);
    const { seedId } = theirs;
    const { userId } = mine;
    expect(await broker.client.call('totp.check', { userId, seedId, code })).toEqual(NONE);
    const unknown = { userId: theirs.userId, seedId: randomUUID(), code };
    expect(await broker.client.call('totp.check', unknown)).toEqual(NONE);
  });

  it('writes nothing when it checks a code', async () => {
    const { userId, seedId, secret } = await started();
    const before = await rows(sql`select * from users where id = ${userId}`);
    const code = codeOfSecret(secret, NOW);
    for (let i = 0; i < 2; i++) {
      const found = await broker.client.call('totp.check', { userId, seedId, code });
      expect(found).toMatchObject({ answer: { step: stepAt(NOW) } });
    }
    expect(await rows(sql`select * from users where id = ${userId}`)).toEqual(before);
    expect(await seedsOf(userId)).toEqual([{ id: seedId }]);
  });
});

describe('the daily purge', () => {
  it('deletes a secret that nobody uses once it is a day old, and keeps the one in use', async () => {
    const { userId, seedId: used } = await started();
    const fresh = await broker.client.call('totp.start', { userId });
    const old = await broker.client.call('totp.start', { userId });
    if (fresh.kind !== 'answer' || old.kind !== 'answer') throw new Error('no answer');
    await rows(sql`update users set totp_seed_id = ${used} where id = ${userId}`);
    await rows(sql`update user_totp_seeds set created_at = now() - interval '25 hours'
                    where user_id = ${userId} and id <> ${fresh.answer.seedId}`);
    const purge = () =>
      db.withActor({ kind: 'system' }, async (trx) => {
        const { rows: purged } = await sql<{ relation: string; affected: string }>`
          select relation, affected from purge_instance_retention(100)`.execute(trx);
        return Number(purged.find(({ relation }) => relation === 'user_totp_seeds')?.affected);
      });
    expect(await purge()).toBe(1);
    expect((await seedsOf(userId)).map(({ id }) => id).sort()).toEqual(
      [used, fresh.answer.seedId].sort(),
    );
    expect(await purge()).toBe(0);
  });
});
