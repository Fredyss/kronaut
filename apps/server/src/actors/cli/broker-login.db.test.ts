import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ensureBrokerLogin, limitAppLogin } from './broker-login.ts';
import { migrateCommand } from './instance-command.ts';

const FIRST = 'a'.repeat(64);
const SECOND = 'b'.repeat(64);

let test: TestDatabase;
let owner: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  owner = createDatabase({ connectionString: test.ownerUrl });
});

afterAll(async () => {
  await owner?.destroy();
  await test?.stop();
});

afterEach(() => vi.unstubAllEnvs());

function run(statement: string): Promise<unknown> {
  return owner.withActor({ kind: 'cli' }, (trx) => sql.raw(statement).execute(trx));
}

async function whoAmI(password: string): Promise<unknown> {
  const url = new URL(test.brokerUrl);
  url.password = password;
  const db = createDatabase({ connectionString: url.toString() });
  try {
    const { rows } = await db.withActor({ kind: 'system' }, (trx) =>
      sql`select current_user as name, pg_has_role(current_user, 'kronaut_broker', 'member') as broker,
                 pg_has_role(current_user, 'kronaut_app', 'member') as app`.execute(trx),
    );
    return rows[0];
  } finally {
    await db.destroy();
  }
}

describe('ensureBrokerLogin', () => {
  const login = { name: 'kronaut_broker_login', broker: true, app: false };

  it('creates the login on an instance that has none', async () => {
    await run('drop role kronaut_broker_login');
    await ensureBrokerLogin(owner, FIRST);
    expect(await whoAmI(FIRST)).toEqual(login);
  });

  it('sets the password of a login that is there, and takes rights back', async () => {
    await run('alter role kronaut_broker_login bypassrls createrole replication');
    await run('grant kronaut_app to kronaut_broker_login');
    await ensureBrokerLogin(owner, SECOND);
    expect(await whoAmI(SECOND)).toEqual(login);
    await expect(whoAmI(FIRST)).rejects.toThrow(/password authentication failed/);
    const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql`select rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication as strong
            from pg_roles where rolname = 'kronaut_broker_login'`.execute(trx),
    );
    expect(rows).toEqual([{ strong: false }]);
  });

  it('takes back a membership that somebody else granted, or that the login passed on', async () => {
    await run('create role helper; create role friend');
    await run('grant kronaut_app to helper with admin option');
    await run('set local role helper; grant kronaut_app to kronaut_broker_login with admin option');
    await run('grant kronaut_operator to kronaut_broker_login with admin option');
    await run('set local role kronaut_broker_login; grant kronaut_operator to friend');
    await run('grant kronaut_broker to kronaut_broker_login with admin option');
    await run('grant kronaut_broker_login to kronaut_app_login');
    await run('set local role kronaut_broker_login; grant kronaut_broker to friend');
    await ensureBrokerLogin(owner, SECOND);
    expect(await whoAmI(SECOND)).toEqual(login);
    const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql`select roleid::regrole::text as role, member::regrole::text as member, admin_option as admin
            from pg_auth_members where member = 'kronaut_broker_login'::regrole
              or roleid in ('kronaut_broker'::regrole, 'kronaut_broker_login'::regrole)`.execute(
        trx,
      ),
    );
    expect(rows).toEqual([
      { role: 'kronaut_broker', member: 'kronaut_broker_login', admin: false },
    ]);
  });

  it('refuses a password it could not take as it is, without repeating it', async () => {
    const weak = "short'; drop";
    const error = await ensureBrokerLogin(owner, weak).catch((err: unknown) => err);
    expect(String(error)).toContain('KRONAUT_BROKER_LOGIN_PASSWORD');
    expect(String(error)).not.toContain(weak);
  });
});

describe('limitAppLogin', () => {
  const limit = async (): Promise<unknown> => {
    const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql`select rolconnlimit as connections from pg_roles where rolname = 'kronaut_app_login'`.execute(
        trx,
      ),
    );
    return rows[0];
  };

  it('is set by migrate, which keeps a limit the operator set', async () => {
    vi.stubEnv('KRONAUT_MIGRATION_DATABASE_URL', test.ownerUrl);
    await run('alter role kronaut_app_login connection limit -1');
    await migrateCommand([]);
    expect(await limit()).toEqual({ connections: 75 });
    await run('alter role kronaut_app_login connection limit 80');
    await migrateCommand([]);
    expect(await limit()).toEqual({ connections: 80 });
  });

  it('only warns when the migration role may not change the login', async () => {
    await run('alter role kronaut_app_login connection limit -1');
    await run(`create role rented_owner login createrole password '${FIRST}'`);
    const url = new URL(test.ownerUrl);
    url.username = 'rented_owner';
    url.password = FIRST;
    const rented = createDatabase({ connectionString: url.toString() });
    const logger = pino({ level: 'silent' });
    const warn = vi.spyOn(logger, 'warn');
    try {
      await limitAppLogin(rented, logger);
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('alter role kronaut_app_login connection limit 75'),
      );
      expect(await limit()).toEqual({ connections: -1 });
    } finally {
      await rented.destroy();
    }
  });

  it('fails on any other error', async () => {
    const url = new URL(test.ownerUrl);
    url.password = 'wrong';
    const locked = createDatabase({ connectionString: url.toString() });
    try {
      await expect(limitAppLogin(locked, pino({ level: 'silent' }))).rejects.toThrow(
        'password authentication failed',
      );
    } finally {
      await locked.destroy();
    }
  });
});
