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
    sql<{ fault: string }>`
      with login as (select oid, rolname from pg_roles where rolname = current_user),
      others as (
        select string_agg(other.rolname, ', ' order by other.rolname) as names
          from pg_roles other, pg_database db
         where db.datname = current_database()
           and other.rolname not in (current_user, 'kronaut_broker')
           and (pg_has_role(other.oid, 'kronaut_broker', 'member') or exists (
             select from pg_roles super where super.rolsuper and pg_has_role(other.oid, super.oid, 'member')))
           and (other.rolname in ('kronaut_app', 'kronaut_app_login', 'kronaut_operator', 'kronaut_operator_login')
                or not pg_has_role(other.oid, db.datdba, 'member')))
      select fault from login, others, lateral (values
        ('it only acts as another login', session_user <> current_user),
        ('it is not in kronaut_broker', not pg_has_role(login.oid, 'kronaut_broker', 'member')),
        ('it or kronaut_broker has a role attribute such as superuser or replication', exists (
          select from pg_roles where rolname in (current_user, 'kronaut_broker')
             and (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication))),
        ('it may pass kronaut_broker on', pg_has_role(login.oid, 'kronaut_broker', 'member with admin option')),
        ('it is in another role', exists (
          select from pg_roles other where other.rolname not in (current_user, 'kronaut_broker')
             and pg_has_role(login.oid, other.oid, 'member'))),
        ('another login is in kronaut_broker: ' || others.names, others.names is not null),
        ('it has grants or objects of its own', exists (
          select from pg_shdepend where refclassid = 'pg_authid'::regclass and refobjid = login.oid))
      ) as checks (fault, found) where found
    `.execute(trx),
  );
  if (rows.length === 0) return;
  throw new ConfigError(
    'KRONAUT_BROKER_DATABASE_URL',
    `must be a login of kronaut_broker alone, but ${rows.map(({ fault }) => fault).join('; ')}`,
  );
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
