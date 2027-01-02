import { execFile } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestInstance,
  createTestUser,
  loginAs,
  type TestInstance,
} from '../../base/http/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { release, restoreComplete } from './instance.ts';
import { beforePause, migrationSql, olderMarkRestored } from './testing.ts';

const CLI = { kind: 'cli' } as const;
const CLI_PATH = join(import.meta.dirname, '../../cli.ts');

let test: TestDatabase;
let owner: Database;
let db: Database;
let operator: Database;
let instance: TestInstance;
const logger = pino({ level: 'silent' });
const INSTANCE_ID = randomUUID();

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  instance = createTestInstance({ db });
  await db.withActor({ kind: 'system' }, (trx) =>
    sql`select instance_fence(${INSTANCE_ID}::uuid)`.execute(trx),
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
  let shipped = '';

  beforeAll(async () => {
    const [row] = await rows(sql<{ definition: string }>`
      select pg_get_functiondef('instance_mark_restored()'::regprocedure) as definition`);
    shipped = row?.definition ?? '';
  });

  // Two tests leave an older instance_mark_restored() behind, and the order is random.
  beforeEach(async () => {
    await rows(sql.raw(shipped));
  });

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

  it('asks to migrate when the schema ends links but pauses no agents, and releases nothing', async () => {
    await rows(sql.raw(await beforePause()));
    await expect(restoreComplete({ db: operator, logger })).rejects.toThrow('kronaut migrate');
    await expect(release({ db: operator, logger }, INSTANCE_ID)).rejects.toThrow('kronaut migrate');
    expect(await rows(sql`select publishing_paused from instance_state`)).toEqual([
      { publishing_paused: true },
    ]);

    const pauses = () =>
      rows(
        sql`select detail from security_events where kind = 'instance.access_paused' order by id`,
      );
    const before = await pauses();
    await rows(sql.raw(await migrationSql('restore_pause')));
    expect(await pauses()).toEqual([
      ...before,
      { detail: { agents_paused: 0, standing_approvals_paused: 0 } },
    ]);
    await expect(restoreComplete({ db: operator, logger })).rejects.toThrow('kronaut migrate');
    await expect(release({ db: operator, logger }, INSTANCE_ID)).rejects.toThrow('kronaut migrate');
    await rows(sql.raw(await migrationSql('restore_pauses_webhooks')));
    await restoreComplete({ db: operator, logger });
    await release({ db: operator, logger }, INSTANCE_ID);
  });

  it.each(['posts', 'feeds'])(
    'releases nothing on a schema that cannot hold %s back',
    async (what) => {
      await restoreComplete({ db: operator, logger });
      await rows(sql.raw(`drop function restore_hold_${what}()`));
      try {
        await expect(release({ db: operator, logger }, INSTANCE_ID)).rejects.toThrow(
          'kronaut migrate',
        );
        expect(await rows(sql`select publishing_paused from instance_state`)).toEqual([
          { publishing_paused: true },
        ]);
      } finally {
        const migration = await migrationSql(`restore_holds_${what}`);
        const from = migration.indexOf(`CREATE FUNCTION restore_hold_${what}`);
        await rows(sql.raw(migration.slice(from)));
      }
    },
  );

  it('pauses an older schema, asks to migrate, and works after that', async () => {
    await rows(sql.raw(await beforePause()));
    await rows(sql`drop function restore_end_review_links()`);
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
    await rows(sql.raw(await migrationSql('restore_ends_review_links')));
    await rows(sql.raw(await migrationSql('restore_pause')));
    await rows(sql.raw(await migrationSql('restore_pauses_webhooks')));
    await restoreComplete({ db: operator, logger });
    expect(await anySession()).toBe(0);
  });

  it('names a restore that ran before restores had names, and only that one', async () => {
    const migrate = async (epoch: number) => {
      await rows(sql`drop trigger trg_instance_state_restore_id on instance_state`);
      await rows(sql`drop function instance_state_restore_id()`);
      await rows(sql`alter table instance_state drop column restore_id`);
      await rows(sql`update instance_state set restore_epoch = ${epoch}`);
      await rows(sql.raw(await migrationSql('restore_mark')));
      return await rows(sql`select restore_id is not null as named from instance_state`);
    };
    expect(await migrate(1)).toEqual([{ named: true }]);
    expect(await migrate(0)).toEqual([{ named: false }]);
  });
});

describe('what the second-factor commands print (AUTH-06)', () => {
  function run(...args: string[]): Promise<{ code: number; out: string; err: string }> {
    const env = {
      PATH: process.env.PATH ?? '',
      LANG: 'C',
      KRONAUT_DATABASE_URL: test.appUrl,
      KRONAUT_OPERATOR_DATABASE_URL: test.operatorUrl,
      KRONAUT_PUBLIC_URL: 'https://kronaut.example.test',
      KRONAUT_SECRET: randomBytes(32).toString('base64'),
      KRONAUT_INSTANCE_ADMINS: 'Printed@example.test, ghost@example.test',
    };
    return new Promise((resolve) => {
      execFile(process.execPath, [CLI_PATH, 'user', ...args], { env }, (failure, out, err) => {
        resolve({ code: failure === null ? 0 : 1, out, err });
      });
    });
  }

  it('lists addresses on stdout and an admin without an account on stderr', async () => {
    await createTestUser(db, 'printed');
    expect(await run('second-factor-missing')).toEqual({
      code: 0,
      out: 'printed@example.test\n',
      err: 'no account: ghost@example.test\n',
    });
  });

  it('prints the clear, and warns when no mail could be queued', async () => {
    await createTestUser(db, 'unqueued');
    const { code, out, err } = await run('clear-second-factor', 'unqueued@example.test');
    expect(code).toBe(0);
    expect(out).toMatch(/^the second factor is cleared/);
    expect(out).toMatch(/\nhttps:\/\/kronaut\.example\.test\/setup-link#token=kro_sul_\S+\n$/);
    expect(err).toContain('no email could be queued');
    expect(err).not.toContain('unqueued@');
  });

  it('prints a setup link alone on stdout', async () => {
    await createTestUser(db, 'linked');
    const { code, out, err } = await run('second-factor-link', 'linked@example.test');
    expect(code).toBe(0);
    expect(out).toMatch(/^https:\/\/kronaut\.example\.test\/setup-link#token=kro_sul_\S+\n$/);
    expect(err).not.toContain('kro_sul_');
  });
});
