import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { ConfigError } from '../../base/config/config.ts';

const PASSWORD = /^[A-Za-z0-9_-]{32,128}$/;
const ITERATIONS = 4096;

function hmac(key: Uint8Array, text: string): Buffer {
  return createHmac('sha256', key).update(text).digest();
}

// PostgreSQL logs a statement that fails, so it gets the password's SCRAM verifier and never the password.
function scramVerifier(password: string): string {
  const salt = randomBytes(16);
  const salted = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
  const stored = createHash('sha256').update(hmac(salted, 'Client Key')).digest('base64');
  const server = hmac(salted, 'Server Key').toString('base64');
  return `SCRAM-SHA-256$${ITERATIONS}:${salt.toString('base64')}$${stored}:${server}`;
}

export async function ensureBrokerLogin(owner: Database, password: string): Promise<void> {
  if (!PASSWORD.test(password)) {
    throw new ConfigError(
      'KRONAUT_BROKER_LOGIN_PASSWORD',
      'must be 32 to 128 letters, digits, dashes or underscores',
    );
  }
  const verifier = sql.lit(scramVerifier(password));
  await owner.withActor({ kind: 'cli' }, async (trx) => {
    const { rows } = await sql`
      select 1 from pg_roles where rolname = 'kronaut_broker_login'`.execute(trx);
    if (rows.length === 0) await sql`create role kronaut_broker_login`.execute(trx);
    await sql`
      alter role kronaut_broker_login login nosuperuser nobypassrls nocreaterole nocreatedb
        noreplication password ${verifier}`.execute(trx);
    const others = await sql<{ name: string; grantor: string }>`
      select r.rolname as name, g.rolname as grantor
        from pg_auth_members m join pg_roles r on r.oid = m.roleid
             join pg_roles g on g.oid = m.grantor
       where m.member = 'kronaut_broker_login'::regrole and r.rolname <> 'kronaut_broker'`.execute(
      trx,
    );
    for (const { name, grantor } of others.rows) {
      await sql`
        revoke ${sql.id(name)} from kronaut_broker_login granted by ${sql.id(grantor)} cascade`.execute(
        trx,
      );
    }
    await sql`grant kronaut_broker to kronaut_broker_login`.execute(trx);
  });
}
