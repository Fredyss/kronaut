import { keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { createDispatch } from './base/broker/dispatch.ts';
import { listenOnSocket } from './base/broker/listener.ts';
import { startWatchdog } from './base/broker/watchdog.ts';
import type { BrokerConfig } from './base/config/broker-config.ts';
import { ConfigError, type Env } from './base/config/config.ts';
import { APP_VERSION } from './base/config/version.ts';

export interface BrokerOptions {
  readonly logger: Logger;
  readonly env?: Env;
}

export interface StartedBroker {
  stop(): Promise<void>;
}

async function requireBrokerLogin(db: Database): Promise<void> {
  const { rows } = await db.withActor({ kind: 'system' }, (trx) =>
    sql<{ bound: boolean }>`
      select session_user = current_user
             and (select bool_and(not (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication))
                    from pg_roles where rolname in (current_user, 'kronaut_broker'))
             and pg_has_role(current_user, 'kronaut_broker', 'member')
             and not exists (
               select from pg_roles other
                where other.rolname not in (current_user, 'kronaut_broker')
                  and pg_has_role(current_user, other.oid, 'member'))
             and not exists (
               select from pg_auth_members m join pg_roles r on r.oid = m.roleid
                where r.rolname = 'kronaut_broker' and m.member <> (select oid from pg_roles where rolname = current_user)
                  and m.member <> (select datdba from pg_database where datname = current_database()))
             and not exists (
               select from pg_shdepend
                where refclassid = 'pg_authid'::regclass
                  and refobjid = (select oid from pg_roles where rolname = current_user)) as bound
    `.execute(trx),
  );
  if (rows[0]?.bound !== true) {
    throw new ConfigError('KRONAUT_BROKER_DATABASE_URL', 'must be a login of kronaut_broker alone');
  }
}

export async function startBroker(
  config: BrokerConfig,
  { logger, env = process.env }: BrokerOptions,
): Promise<StartedBroker> {
  // No action opens a secret yet; a broker without its KEK should still fail here, not at the first one.
  keyringFromEnv(env);
  const db = createDatabase({
    connectionString: config.databaseUrl,
    applicationName: 'kronaut-broker',
    onPoolError: (err) => logger.error({ err }, 'database pool error'),
  });
  try {
    await requireBrokerLogin(db);
    const dispatch = createDispatch({ ping: async () => ({ version: APP_VERSION }) }, logger);
    const probe = await listenOnSocket(config.probeSocket, dispatch);
    const listener = await listenOnSocket(config.socket, dispatch).catch(async (err: unknown) => {
      await probe.stop();
      throw err;
    });
    const watchdog = startWatchdog({ path: config.probeSocket });
    const stop = async (): Promise<void> => {
      await watchdog.stop();
      await listener.stop();
      await probe.stop();
      await db.destroy();
    };
    let stopping: Promise<void> | null = null;
    return {
      stop: () => {
        stopping ??= stop();
        return stopping;
      },
    };
  } catch (err) {
    await db.destroy();
    throw err;
  }
}
