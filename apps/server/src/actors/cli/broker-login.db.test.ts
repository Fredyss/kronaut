import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ensureBrokerLogin } from './broker-login.ts';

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
    await run('set local role kronaut_broker_login; grant kronaut_broker to friend');
    await ensureBrokerLogin(owner, SECOND);
    expect(await whoAmI(SECOND)).toEqual(login);
    const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql`select roleid::regrole::text as role, member::regrole::text as member, admin_option as admin
            from pg_auth_members where member = 'kronaut_broker_login'::regrole
              or roleid = 'kronaut_broker'::regrole`.execute(trx),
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
