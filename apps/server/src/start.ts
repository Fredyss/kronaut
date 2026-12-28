import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { createHttpClient } from '@kronaut/egress';
import type { Mailer } from '@kronaut/egress/smtp';
import { createLocalStore, deriveMediaSigningKey, type MediaStore } from '@kronaut/media';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { type Runner, run, type Task, type TaskList } from 'graphile-worker';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { revokeTask } from './access/channels/revoke.ts';
import { assistantReady } from './actors/assistant/ready.ts';
import { createMediaAccess, createMediaSigner } from './actors/media/access.ts';
import { MEDIA_IMPORT_EGRESS, mediaImportTask } from './actors/media/import/import.ts';
import { createMediaServer, MEDIA_LIMITS } from './actors/media/server.ts';
import { type Staging, stagingIn } from './actors/media/staging.ts';
import { mediaProcessTask } from './actors/media/video/process.ts';
import { metaLifecycleTask } from './actors/meta/lifecycle.ts';
import { connectionEndedTask } from './actors/standing-approvals/connection-ended.ts';
import { exportFilesIn } from './actors/workspace-export/files.ts';
import { workspaceExportTask } from './actors/workspace-export/run.ts';
import { API_BODY_LIMITS, API_SIGN_IN, apiRoutes } from './api-routes.ts';
import { createBrokerClient } from './base/broker/client.ts';
import { overSocket } from './base/broker/socket-exchange.ts';
import type { ServerConfig, ServerRole } from './base/config/config.ts';
import { ConfigError, type Env } from './base/config/env.ts';
import { APP_VERSION } from './base/config/version.ts';
import { type AccessVerifier, bootAccess } from './base/http/caller/access.ts';
import { drain, listen } from './base/http/listen.ts';
import { createHttpApp, deriveHttpKeys, type HttpDeps } from './base/http/pipeline/kernel.ts';
import { loadWebApp } from './base/http/web.ts';
import { createProviderRegistry } from './base/providers/providers.ts';
import { cronItems, cronTaskList, cronTasks } from './cron.ts';
import { securityNoticeTask } from './identity/auth/security-notice.ts';
import { type Heartbeat, startHeartbeat, workerAlive } from './infrastructure/jobs/heartbeat.ts';
import { fence } from './infrastructure/jobs/instance-fence.ts';
import { type LockSweep, openJobSession, startJobLocks } from './infrastructure/jobs/job-locks.ts';
import { jobLogger } from './infrastructure/jobs/job-queue.ts';
import { JOBS } from './infrastructure/jobs/jobs.ts';
import { stopRunner } from './infrastructure/jobs/stop-runner.ts';
import { type EmailDeps, emailDeps, mailerFor } from './records/notifications/email.ts';
import { workspaceNoticeTask } from './records/notifications/workspace-notice.ts';
import { SHORTENER_EGRESS } from './records/short-links/api.ts';
import { flagAccount } from './steps/publish/incidents.ts';
import { shortLinksTask } from './steps/publish/shorten/ensure.ts';
import { publishDeps, publishTask } from './steps/publish/task.ts';
import { verifyTask } from './steps/publish/verify/verify.ts';

// The feed check runs from the cron list; nothing queues refresh_credential.
type WorkerJob = Exclude<(typeof JOBS)[keyof typeof JOBS], 'rss' | 'refresh_credential'>;

const WORKER_CONCURRENCY = 4;

export interface StartOptions {
  readonly logger: Logger;
  readonly env?: Env;
  onFailure(err: unknown): void;
}

export interface StartedServer {
  readonly port: number | null;
  stop(): Promise<void>;
}

type Clock = () => Temporal.Instant;

function started(http: Server | null, stop: () => Promise<void>): StartedServer {
  let stopping: Promise<void> | null = null;
  return {
    port: http === null ? null : (http.address() as AddressInfo).port,
    stop: () => {
      stopping ??= stop();
      return stopping;
    },
  };
}

async function startMedia(config: ServerConfig, clock: Clock): Promise<StartedServer> {
  const media = createMediaServer({
    store: createLocalStore(join(config.dataDir, 'media')),
    signingKey: deriveMediaSigningKey(config.secret),
    clock,
  });
  const http = await listen(media.fetch, config.port, MEDIA_LIMITS);
  return started(http, () => drain(http));
}

interface Running {
  heartbeat: Heartbeat | null;
  lockSweep: LockSweep | null;
  runner: Runner | null;
  runnerStopped: boolean;
  poolDraining: boolean;
  stopping: boolean;
  http: Server | null;
  access: AccessVerifier | null;
  mailer: Mailer | null;
  apiMailer: Mailer | null;
}

interface Boot {
  readonly config: ServerConfig;
  readonly databaseUrl: string;
  readonly options: StartOptions;
  readonly db: Database;
  readonly clock: Clock;
  readonly providers: ReturnType<typeof createProviderRegistry>;
  readonly keyring: ReturnType<typeof keyringFromEnv>;
  readonly state: Running;
}

async function stopAll(db: Database, state: Running): Promise<void> {
  state.stopping = true;
  state.access?.stop();
  try {
    const { heartbeat, http, lockSweep, runner } = state;
    const steps = await Promise.allSettled([
      lockSweep?.stop(),
      http === null ? undefined : drain(http),
      runner === null ? undefined : stopRunner(state, runner),
    ]);
    // a draining worker still holds its locks, so its heartbeat has to outlive the runner
    const expired = await Promise.allSettled([heartbeat?.stop()]);
    const failed = [...steps, ...expired].find(
      (step): step is PromiseRejectedResult => step.status === 'rejected',
    );
    if (failed !== undefined) throw failed.reason;
  } finally {
    state.mailer?.close();
    state.apiMailer?.close();
    await db.destroy();
  }
}

interface WorkerParts {
  readonly publishing: ReturnType<typeof publishDeps>;
  readonly store: MediaStore;
  readonly staging: Staging;
  readonly email: EmailDeps | null;
}

function workerTasks(boot: Boot, { publishing, store, staging, email }: WorkerParts): TaskList {
  const { config, db, clock, options } = boot;
  const { logger } = options;
  const http = createHttpClient(MEDIA_IMPORT_EGRESS);
  const files = exportFilesIn(config.dataDir);
  const sweeps = { ...publishing, staging, store, exportFiles: files };
  return {
    ...cronTaskList(db, logger, sweeps, email),
    [JOBS.publish]: publishTask(publishing),
    [JOBS.verify]: verifyTask(publishing),
    [JOBS.revokeCredential]: revokeTask({ ...publishing, flagAccount }),
    [JOBS.mediaProcess]: mediaProcessTask({ db, store, staging, logger }),
    [JOBS.mediaImport]: mediaImportTask({ db, store, staging, http, logger }),
    [JOBS.metaLifecycle]: metaLifecycleTask({ db, logger }),
    [JOBS.shortLinks]: shortLinksTask(publishing),
    [JOBS.connectionEnded]: connectionEndedTask({ db, logger }),
    [JOBS.securityNotice]: securityNoticeTask({ db, mailer: email?.mailer ?? null, logger }),
    [JOBS.workspaceExport]: workspaceExportTask({ db, store, files, logger, now: clock }),
    [JOBS.workspaceNotice]: workspaceNoticeTask({ db, email, logger }),
  } satisfies Record<WorkerJob, Task>;
}

async function startWorker(boot: Boot): Promise<void> {
  const { config, options, db, clock, providers, keyring, state } = boot;
  const { logger } = options;
  const store = createLocalStore(join(config.dataDir, 'media'));
  const staging = stagingIn(config.dataDir);
  const publishing = publishDeps({
    db,
    providers,
    keyring,
    media: createMediaAccess({
      db,
      store,
      signingKey: deriveMediaSigningKey(config.secret),
      mediaBaseUrl: config.mediaUrl,
      clock,
    }),
    logger,
    workerId: config.workerId,
    publicBaseUrl: config.publicUrl.origin,
    now: clock,
    shortLinks: { http: createHttpClient(SHORTENER_EGRESS) },
  });
  const email = emailDeps(config, db, logger);
  state.mailer = email?.mailer ?? null;

  const session = openJobSession(boot.databaseUrl);
  const jobs = await run({
    connectionString: session.connectionString,
    events: session.events,
    concurrency: WORKER_CONCURRENCY,
    logger: jobLogger(logger),
    noHandleSignals: true,
    taskList: workerTasks(boot, { publishing, store, staging, email }),
    parsedCronItems: cronItems(email !== null),
  });
  state.runner = jobs;
  jobs.events.on('stop', () => {
    state.runnerStopped = true;
  });
  jobs.events.on('pool:gracefulShutdown', () => {
    state.poolDraining = true;
  });
  const stoppedOnItsOwn = (err: unknown): void => {
    if (state.stopping) return;
    state.heartbeat
      ?.stop()
      .catch((expired: unknown) => logger.warn({ err: expired }, 'heartbeat expiry failed'));
    options.onFailure(err);
  };
  jobs.promise.then(
    () => stoppedOnItsOwn(new Error('job runner stopped')),
    (err: unknown) => stoppedOnItsOwn(err),
  );
  state.lockSweep = await startJobLocks(db, config.workerId, session, logger);
}

async function startApi(boot: Boot): Promise<void> {
  const { config, db, clock, providers, keyring, state } = boot;
  const { logger } = boot.options;
  if (config.access !== null) state.access = await bootAccess(config.access, logger, clock);
  else logger.warn('per-IP rate limits are off behind a proxy until ACCESS_AUD is set');
  const access = state.access;
  const deps: HttpDeps = {
    db,
    keys: deriveHttpKeys(config.secret),
    logger,
    clock,
    publicBaseUrl: config.publicUrl.origin,
    instanceAdmins: config.instanceAdmins,
    sourceUrl: config.sourceUrl,
    readiness: async () => !state.stopping && (await workerAlive(db)),
    ...API_SIGN_IN,
    routeBodyLimits: API_BODY_LIMITS,
    trustCloudflareIp: access !== null,
    ...(access === null ? {} : { access }),
    accessExemptAgentAuth: config.access?.exemptAgentAuth === true,
    ...(config.webDir === null ? {} : { web: loadWebApp(config.webDir, config.mediaUrl) }),
  };
  // Review link invites and codes go out while the request waits, so the API process has a mailer of its own.
  state.apiMailer = mailerFor(config.smtp, logger);
  const store = createLocalStore(join(config.dataDir, 'media'));
  const staging = stagingIn(config.dataDir);
  const signer = createMediaSigner({
    signingKey: deriveMediaSigningKey(config.secret),
    mediaBaseUrl: config.mediaUrl,
    clock,
  });
  const routes = apiRoutes({
    http: deps,
    store,
    signer,
    staging,
    exportFiles: exportFilesIn(config.dataDir),
    keyring,
    providers,
    cronTasks: cronTasks(config.smtp !== null),
    mailer: state.apiMailer,
    assistantConfigured: assistantReady(config.assistant, logger),
    broker: createBrokerClient(overSocket(config.brokerSocket)),
  });
  const api = createHttpApp(deps, routes);
  state.http = await listen(api.fetch, config.port);
}

export async function startServer(
  config: ServerConfig,
  options: StartOptions,
): Promise<StartedServer> {
  const { logger } = options;
  const clock: Clock = () => Temporal.Now.instant();
  if (config.role === 'media') return startMedia(config, clock);
  const { databaseUrl } = config;
  if (databaseUrl === null) throw new ConfigError('KRONAUT_DATABASE_URL', 'is required');

  const serves = (role: ServerRole): boolean => config.role === 'all' || config.role === role;
  const db = createDatabase({
    connectionString: databaseUrl,
    applicationName: `kronaut-${config.role}`,
    onPoolError: (err) => logger.error({ err }, 'database pool error'),
  });
  const state: Running = {
    heartbeat: null,
    lockSweep: null,
    runner: null,
    runnerStopped: false,
    poolDraining: false,
    stopping: false,
    http: null,
    access: null,
    mailer: null,
    apiMailer: null,
  };
  const stop = (): Promise<void> => stopAll(db, state);

  try {
    await fence(db, config.instanceId, logger);
    state.heartbeat = await startHeartbeat({
      db,
      logger,
      workerId: config.workerId,
      role: config.role,
      appVersion: APP_VERSION,
      startedAt: clock(),
    });

    const providers = createProviderRegistry(manifests, runtimes);
    const keyring = keyringFromEnv(options.env ?? process.env);
    const boot: Boot = { config, databaseUrl, options, db, clock, providers, keyring, state };

    if (serves('worker')) await startWorker(boot);
    if (serves('api')) await startApi(boot);
  } catch (err) {
    await stop().catch((cleanup: unknown) => logger.error({ err: cleanup }, 'cleanup failed'));
    throw err;
  }

  return started(state.http, stop);
}
