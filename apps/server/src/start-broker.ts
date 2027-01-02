import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { type Keyring, keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { createHttpClient, type HttpClient } from '@kronaut/egress';
import { createLocalStore } from '@kronaut/media';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { type BrokerHandlers, createDispatch } from './base/broker/dispatch.ts';
import { listenOnSocket } from './base/broker/listener.ts';
import { startWatchdog } from './base/broker/watchdog.ts';
import type { BrokerConfig } from './base/config/broker-config.ts';
import { ConfigError, type Env } from './base/config/env.ts';
import { APP_VERSION } from './base/config/version.ts';
import { createProviderRegistry, type ProviderRegistry } from './base/providers/providers.ts';
import { readAccount } from './broker/analytics/account.ts';
import { readPosts } from './broker/analytics/posts.ts';
import { checkTotp, startTotp } from './broker/authenticator/totp.ts';
import { botTokens } from './broker/channels/bot-tokens.ts';
import { capabilitiesReader } from './broker/channels/capabilities.ts';
import { connectChat } from './broker/channels/connect-chat.ts';
import { finishConnect } from './broker/channels/connect-finish.ts';
import { startConnect } from './broker/channels/connect-start.ts';
import { disconnect } from './broker/channels/disconnect.ts';
import { dropData } from './broker/channels/drop-data.ts';
import { endChannel } from './broker/channels/end-channel.ts';
import { liveOptions } from './broker/channels/live-options.ts';
import { candidates, discard, pick } from './broker/channels/offers.ts';
import { credentialRefresher } from './broker/channels/refresh.ts';
import { revoke } from './broker/channels/revoke.ts';
import { disableApp, registerApp, replaceSecret } from './broker/channels/workspace-apps.ts';
import { countClicks, ensureLinks } from './broker/links/links.ts';
import { checkShortener, removeShortener, saveShortener } from './broker/links/shortener.ts';
import { applyRequest, emptyChannel } from './broker/meta/apply.ts';
import { signedRequestVerifier } from './broker/meta/verify.ts';
import { createAlive } from './broker/publish/alive.ts';
import { checkSend } from './broker/publish/check.ts';
import { setCoverOnce } from './broker/publish/cover/set-cover.ts';
import type { PublishRunDeps } from './broker/publish/deps.ts';
import { createMediaRoom, type MediaFiles } from './broker/publish/media.ts';
import { runPublish } from './broker/publish/run.ts';
import { tidyWorkspace } from './broker/upkeep/tidy.ts';
import { deliverWebhook } from './broker/webhooks/deliver.ts';
import { WEBHOOK_EGRESS } from './broker/webhooks/egress.ts';
import { changeUrl, createEndpoint, removeEndpoint, rotateSecret } from './broker/webhooks/save.ts';
import type { NetworkDeps } from './broker-steps/network/deps.ts';
import { SHORTENER_EGRESS } from './records/short-links/api.ts';

// Over all runs. A run that finds no room waits for it before its first public step.
const MEDIA_ROOM_BYTES = 384 * 1024 * 1024;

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
  readonly providers: ProviderRegistry;
  readonly publicBaseUrl: string;
  readonly logger: Logger;
  readonly files: MediaFiles;
  readonly stopping?: AbortSignal;
  readonly now?: () => Temporal.Instant;
  readonly webhookHttp?: HttpClient;
  readonly shortenerHttp?: HttpClient;
  readonly linkBudgetMs?: number;
}

type ChannelHandlers = Omit<
  BrokerHandlers,
  | 'ping'
  | 'workspace.tidy'
  | `links.${string}`
  | `publish.${string}`
  | `webhook.${string}`
  | `shortener.${string}`
  | `totp.${string}`
>;

function channelHandlers(deps: NetworkDeps): ChannelHandlers {
  const bots = botTokens(deps);
  return {
    'channel.connect_start': (input, signal) => startConnect(deps, input, signal),
    'channel.connect_finish': (input, signal) => finishConnect(deps, input, signal),
    'channel.connect_chat': (input, signal) => connectChat(deps, input, signal),
    'channel.connect_candidates': (input) => candidates(deps, input),
    'channel.connect_pick': (input) => pick(deps, input),
    'channel.connect_discard': (input) => discard(deps, input),
    'channel.disconnect': (input) => disconnect(deps, input),
    'channel.end': (input) => endChannel(deps, input),
    'channel.revoke': (input, signal) => revoke(deps, input, signal),
    'channel.drop_data': (input) => dropData(deps, input),
    'channel.live_options': (input, signal) => liveOptions(deps, input, signal),
    'channel.capabilities': capabilitiesReader(deps),
    'credential.refresh': credentialRefresher(deps),
    'analytics.post': (input, signal) => readPosts(deps, input, signal),
    'analytics.account': (input, signal) => readAccount(deps, input, signal),
    'app.register': (input) => registerApp(deps, input),
    'app.replace_secret': (input) => replaceSecret(deps, input),
    'app.check_bot_token': bots.check,
    'app.save_bot_token': bots.save,
    'app.disable': (input) => disableApp(deps, input),
    'meta.verify': signedRequestVerifier(deps),
    'meta.apply': (input) => applyRequest(deps, input),
    'meta.empty_channel': (input) => emptyChannel(deps, input),
  };
}

function publishHandlers(
  deps: Omit<PublishRunDeps, 'alive' | 'workerId'>,
): Pick<BrokerHandlers, `publish.${string}` & keyof BrokerHandlers> {
  const publishing = { ...deps, alive: createAlive(), workerId: `broker:${randomUUID()}` };
  return {
    'publish.run': (input, signal) => runPublish(publishing, input, signal),
    'publish.check': (input, signal) => checkSend(publishing, input, signal),
    'publish.cover': (input, signal) => setCoverOnce(publishing, input, signal),
  };
}

export function brokerHandlers({
  db,
  keyring,
  providers,
  publicBaseUrl,
  logger,
  files,
  stopping = new AbortController().signal,
  now = () => Temporal.Now.instant(),
  webhookHttp = createHttpClient(WEBHOOK_EGRESS),
  shortenerHttp = createHttpClient(SHORTENER_EGRESS),
  linkBudgetMs,
}: HandlerDeps): BrokerHandlers {
  const webhooks = { db, keyring, logger, now, http: webhookHttp };
  const channels = { db, keyring, providers, publicBaseUrl, logger, now };
  const links = { db, keyring, http: shortenerHttp };
  const shortLinks = { http: shortenerHttp, budgetMs: linkBudgetMs };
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
    'links.ensure': (input) => ensureLinks({ ...links, providers, budgetMs: linkBudgetMs }, input),
    'links.clicks': (input) =>
      countClicks({ ...links, logger, now, budgetMs: linkBudgetMs }, input),
    'workspace.tidy': (input) => tidyWorkspace({ db }, input),
    'totp.start': (input) => startTotp({ db, keyring, now }, input),
    'totp.check': (input) => checkTotp({ db, keyring, now }, input),
    ...publishHandlers({ ...channels, files, shortLinks, stopping }),
    ...channelHandlers(channels),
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
    const providers = createProviderRegistry(manifests, runtimes);
    const publicBaseUrl = config.publicUrl.origin;
    const files = {
      store: createLocalStore(join(config.dataDir, 'media')),
      room: createMediaRoom(MEDIA_ROOM_BYTES),
      mediaOrigin: config.mediaUrl.origin,
    };
    const stopSends = new AbortController();
    const running = new Set<Promise<unknown>>();
    const handlers = brokerHandlers({
      db,
      keyring,
      providers,
      publicBaseUrl,
      logger,
      files,
      stopping: stopSends.signal,
    });
    const dispatch = createDispatch(handlers, logger, running);
    const probe = await listenOnSocket(config.probeSocket, dispatch);
    const listener = await listenOnSocket(config.socket, dispatch).catch(async (err: unknown) => {
      await probe.stop();
      throw err;
    });
    const watchdog = startWatchdog({ path: config.probeSocket });
    const stop = async (): Promise<void> => {
      stopSends.abort(new Error('the broker is stopping'));
      await watchdog.stop();
      await listener.stop();
      await probe.stop();
      // A send whose caller has gone still has its result to write down.
      while (running.size > 0) await Promise.allSettled(running);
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
