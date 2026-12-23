import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestInstance,
  createTestUser,
  loginAs,
  type TestInstance,
} from '../../base/http/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { restoreComplete } from './instance.ts';
import { migrationSql, olderMarkRestored } from './testing.ts';

const CLI = { kind: 'cli' } as const;

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
let instance: TestInstance;
const logger = pino({ level: 'silent' });

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  instance = createTestInstance({ db });
  await db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${randomUUID()}::uuid)`.execute(trx),
  );
});

afterAll(async () => {
  await Promise.all([db?.destroy(), owner?.destroy(), operator?.destroy()]);
  await test?.stop();
});

async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return await owner.withActor(CLI, async (trx) => (await query.execute(trx)).rows);
}

describe('kronaut restore-complete', () => {
  async function anySession(): Promise<number> {
    return (await rows(sql`select id from sessions`)).length;
  }

  it('ends every session, one that is still being written included', async () => {
    const id = await createTestUser(db, 'restored');
    await loginAs(instance.app, 'restored');
    await whileHeld(
      owner,
      (trx) =>
        sql`insert into sessions (token_hash, user_id, expires_at, idle_expires_at, reauthenticated_at)
            values (${randomBytes(32)}, ${id}, now() + interval '1 day', now() + interval '1 day', now())`.execute(
          trx,
        ),
      async () => {
        await restoreComplete({ db: operator, logger });
        return new Response();
      },
    );
    expect(await anySession()).toBe(0);
  });

  it('pauses an older schema, asks to migrate, and works after that', async () => {
    await rows(sql`drop function second_factor_missing(text), second_factor_clear(uuid)`);
    await rows(sql.raw(await olderMarkRestored()));
    await rows(sql`update instance_state set publishing_paused = false, paused_reason = null`);
    await createTestUser(db, 'older');
    await loginAs(instance.app, 'older');

    await expect(restoreComplete({ db: operator, logger })).rejects.toThrow('kronaut migrate');
    expect(await rows(sql`select publishing_paused, paused_reason from instance_state`)).toEqual([
      { publishing_paused: true, paused_reason: 'restore_quarantine' },
    ]);
    expect(await anySession()).toBe(1);

    await rows(sql.raw(await migrationSql('second_factor_recovery')));
    await restoreComplete({ db: operator, logger });
    expect(await anySession()).toBe(0);
  });
});
