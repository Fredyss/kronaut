import { type Keyring, keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { createHttpClient, type HttpClient } from '@kronaut/egress';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { type BrokerHandlers, createDispatch } from './base/broker/dispatch.ts';
import { listenOnSocket } from './base/broker/listener.ts';
import { startWatchdog } from './base/broker/watchdog.ts';
import type { BrokerConfig } from './base/config/broker-config.ts';
import { ConfigError, type Env } from './base/config/config.ts';
import { APP_VERSION } from './base/config/version.ts';
import { checkShortener, removeShortener, saveShortener } from './broker/links/shortener.ts';
import { tidyWorkspace } from './broker/upkeep/tidy.ts';
import { deliverWebhook } from './broker/webhooks/deliver.ts';
import { WEBHOOK_EGRESS } from './broker/webhooks/egress.ts';
import { changeUrl, createEndpoint, removeEndpoint, rotateSecret } from './broker/webhooks/save.ts';
import { SHORTENER_EGRESS } from './records/short-links/api.ts';

export interface BrokerOptions {
  readonly logger: Logger;
  readonly env?: Env;
}

export interface StartedBroker {
  stop(): Promise<void>;
}

export interface HandlerDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly logger: Logger;
  readonly now?: () => Temporal.Instant;
  readonly webhookHttp?: HttpClient;
  readonly shortenerHttp?: HttpClient;
}

export function brokerHandlers({
  db,
  keyring,
  logger,
  now = () => Temporal.Now.instant(),
  webhookHttp = createHttpClient(WEBHOOK_EGRESS),
  shortenerHttp = createHttpClient(SHORTENER_EGRESS),
}: HandlerDeps): BrokerHandlers {
  const webhooks = { db, keyring, logger, now, http: webhookHttp };
  const links = { db, keyring, http: shortenerHttp };
  return {
    ping: async () => ({ version: APP_VERSION }),
    'webhook.create': (input) => createEndpoint(webhooks, input),
    'webhook.change_url': (input) => changeUrl(webhooks, input),
    'webhook.rotate': (input) => rotateSecret(webhooks, input),
    'webhook.remove': (input) => removeEndpoint(webhooks, input),
    'webhook.deliver': (input, signal) => deliverWebhook(webhooks, input, signal),
    'shortener.check': (input, signal) => checkShortener(links, input, signal),
    'shortener.save': (input) => saveShortener(links, input),
    'shortener.remove': (input) => removeShortener(links, input),
    'workspace.tidy': (input) => tidyWorkspace({ db }, input),
  };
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
           and case when other.rolname in ('kronaut_app', 'kronaut_app_login', 'kronaut_operator', 'kronaut_operator_login')
             then pg_has_role(other.oid, 'kronaut_broker', 'member') or exists (
               select from pg_roles power where pg_has_role(other.oid, power.oid, 'member')
                 and (power.rolsuper or power.rolname in ('pg_execute_server_program', 'pg_write_server_files')))
             else pg_has_role(other.oid, 'kronaut_broker', 'member') and not exists (
               select from pg_roles admin where pg_has_role(other.oid, admin.oid, 'member')
                 and (admin.rolsuper or admin.oid = db.datdba)) end)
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
        ('another role can act as kronaut_broker: ' || others.names, others.names is not null),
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
  const keyring = keyringFromEnv(env);
  const db = createDatabase({
    connectionString: config.databaseUrl,
    applicationName: 'kronaut-broker',
    lockTimeoutMs: 5_000,
    statementTimeoutMs: 10_000,
    onPoolError: (err) => logger.error({ err }, 'database pool error'),
  });
  try {
    await requireBrokerLogin(db);
    const dispatch = createDispatch(brokerHandlers({ db, keyring, logger }), logger);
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
