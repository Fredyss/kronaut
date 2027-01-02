import { createDatabase, type Database } from '@kronaut/db';
import { createHttpClient } from '@kronaut/egress';
import { deriveMediaSigningKey, type MediaStore, type Staging } from '@kronaut/media';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { run, type Task, type TaskList } from 'graphile-worker';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { revokeTask } from './access/channels/revoke-job.ts';
import { createMediaAccess, createMediaSigner } from './actors/media/access.ts';
import { MEDIA_IMPORT_EGRESS, mediaImportTask } from './actors/media/import/import.ts';
import { createMediaServer, MEDIA_LIMITS } from './actors/media/server.ts';
import { mediaProcessTask } from './actors/media/video/process.ts';
import { metaLifecycleTask } from './actors/meta/lifecycle.ts';
import { connectionEndedTask } from './actors/standing-approvals/connection-ended.ts';
import { stopPostsTask } from './actors/workspace-deletion/tasks.ts';
import { exportFilesIn } from './actors/workspace-export/files.ts';
import { workspaceExportTask } from './actors/workspace-export/run.ts';
import { API_BODY_LIMITS, API_SIGN_IN, apiRoutes } from './api-routes.ts';
import { type BrokerClient, createBrokerClient } from './base/broker/client.ts';
import { overSocket } from './base/broker/socket-exchange.ts';
import type { ServerConfig, ServerRole } from './base/config/config.ts';
import { ConfigError } from './base/config/env.ts';
import { APP_VERSION } from './base/config/version.ts';
import { bootAccess } from './base/http/caller/access.ts';
import { drain, listen, type StartedServer, started } from './base/http/listen.ts';
import { createHttpApp, deriveHttpKeys, type HttpDeps } from './base/http/pipeline/kernel.ts';
import { loadWebApp } from './base/http/web.ts';
import { createProviderRegistry } from './base/providers/providers.ts';
import { cronTaskList } from './cron.ts';
import { firstPasswordDeps } from './identity/auth/first-password.ts';
import { securityNoticeTask } from './identity/auth/security-notice.ts';
import { type DeletionLog, deletionLogIn } from './infrastructure/deletion-log/log.ts';
import { registerDeletionLog } from './infrastructure/deletion-log/register.ts';
import { cronItems, cronTasks } from './infrastructure/jobs/cron-items.ts';
import { CRON_TASKS } from './infrastructure/jobs/cron-tasks.ts';
import { startHeartbeat, workerAlive } from './infrastructure/jobs/heartbeat.ts';
import { fence } from './infrastructure/jobs/instance-fence.ts';
import { openJobSession, startJobLocks } from './infrastructure/jobs/job-locks.ts';
import { jobLogger } from './infrastructure/jobs/job-queue.ts';
import { JOBS, WORKER_CONCURRENCY } from './infrastructure/jobs/jobs.ts';
import { enqueueMediaEncrypt } from './infrastructure/jobs/media-jobs.ts';
import { notRunning, type Running, stopAll } from './infrastructure/jobs/running.ts';
import {
  type MediaFolder,
  openMediaFolder,
  openMediaFolderToServe,
} from './infrastructure/media-keys/media-folder.ts';
import { type EmailDeps, emailDeps, mailerFor } from './records/notifications/email.ts';
import { workspaceNoticeTask } from './records/notifications/workspace-notice.ts';
import { shortLinksTask } from './steps/publish/short-links-task.ts';
import { publishDeps, publishTask } from './steps/publish/task.ts';
import { verifyTask } from './steps/publish/verify/verify.ts';

// The feed check runs from the cron list; nothing queues refresh_credential.
type WorkerJob = Exclude<(typeof JOBS)[keyof typeof JOBS], 'rss' | 'refresh_credential'>;

export interface StartOptions {
  readonly logger: Logger;
  onFailure(err: unknown): void;
}

type Clock = () => Temporal.Instant;

async function startMedia(
  config: ServerConfig,
  logger: Logger,
  clock: Clock,
): Promise<StartedServer> {
  const media = createMediaServer({
    ...(await openMediaFolderToServe(config, logger)),
    signingKey: deriveMediaSigningKey(config.secret),
    clock,
    logger,
  });
  const http = await listen(media.fetch, config.port, MEDIA_LIMITS);
  return started(http, () => drain(http));
}

interface Boot {
  readonly config: ServerConfig;
  readonly databaseUrl: string;
  readonly options: StartOptions;
  readonly db: Database;
  readonly clock: Clock;
  readonly providers: ReturnType<typeof createProviderRegistry>;
  readonly deletionLog: DeletionLog;
  readonly mediaFolder: MediaFolder;
  readonly broker: BrokerClient;
  readonly state: Running;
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
  const files = exportFilesIn(config.dataDir, boot.mediaFolder.sealing);
  const sweeps = {
    ...publishing,
    staging,
    store,
    exportFiles: files,
    deletionLog: boot.deletionLog,
    broker: boot.broker,
    encrypting: boot.mediaFolder.encrypting,
  };
  return {
    ...cronTaskList(db, logger, sweeps, email),
    [JOBS.publish]: publishTask(publishing),
    [JOBS.verify]: verifyTask(publishing),
    [JOBS.revokeCredential]: revokeTask({ db, broker: boot.broker, logger }),
    [JOBS.mediaProcess]: mediaProcessTask({ db, store, staging, logger }),
    [JOBS.mediaImport]: mediaImportTask({ db, store, staging, http, logger }),
    [JOBS.metaLifecycle]: metaLifecycleTask({ db, broker: boot.broker, logger }),
    [JOBS.shortLinks]: shortLinksTask(boot),
    [JOBS.connectionEnded]: connectionEndedTask({ db, logger }),
    [JOBS.securityNotice]: securityNoticeTask({
      db,
      mailer: email?.mailer ?? null,
      logger,
      firstPassword: firstPasswordDeps(config),
    }),
    [JOBS.workspaceExport]: workspaceExportTask({ db, store, files, logger, now: clock }),
    [JOBS.workspaceStopPosts]: stopPostsTask({ db, logger }),
    [JOBS.workspaceNotice]: workspaceNoticeTask({ db, email, logger }),
  } satisfies Record<WorkerJob, Task>;
}

async function startWorker(boot: Boot): Promise<void> {
  const { config, options, db, clock, providers, state } = boot;
  const { store, staging } = boot.mediaFolder;
  const { logger } = options;
  const publishing = publishDeps({
    db,
    broker: boot.broker,
    providers,
    media: createMediaAccess({
      db,
      signingKey: deriveMediaSigningKey(config.secret),
      mediaBaseUrl: config.mediaUrl,
      clock,
    }),
    store,
    logger,
    workerId: config.workerId,
    now: clock,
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
  await jobs.addJob(CRON_TASKS.tzRecompute, {}, { jobKey: 'tz_recompute:start', maxAttempts: 1 });
  await db.withActor({ kind: 'system' }, (trx) => enqueueMediaEncrypt(trx, { from: null }));
  state.lockSweep = await startJobLocks(db, config.workerId, session, logger);
}

async function startApi(boot: Boot): Promise<void> {
  const { config, db, clock, providers, state } = boot;
  const { store, staging } = boot.mediaFolder;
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
    accessSignUp: config.access?.signUp === true,
    ...(config.webDir === null ? {} : { web: loadWebApp(config.webDir, config.mediaUrl) }),
  };
  // Review link invites and codes go out while the request waits, so the API process has a mailer of its own.
  state.apiMailer = mailerFor(config.smtp, logger);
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
    exportFiles: exportFilesIn(config.dataDir, boot.mediaFolder.sealing),
    deletionLog: boot.deletionLog,
    providers,
    cronTasks: cronTasks(config.smtp !== null),
    mailer: state.apiMailer,
    broker: boot.broker,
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
  if (config.role === 'media') return startMedia(config, logger, clock);
  const { databaseUrl } = config;
  if (databaseUrl === null) throw new ConfigError('KRONAUT_DATABASE_URL', 'is required');

  const serves = (role: ServerRole): boolean => config.role === 'all' || config.role === role;
  const db = createDatabase({
    connectionString: databaseUrl,
    applicationName: `kronaut-${config.role}`,
    onPoolError: (err) => logger.error({ err }, 'database pool error'),
  });
  const state = notRunning();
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
    const deletionLog = deletionLogIn(config.dataDir, logger);
    await registerDeletionLog(db, deletionLog, logger);
    const broker = createBrokerClient(overSocket(config.brokerSocket));
    const mediaFolder = await openMediaFolder(db, config);
    await mediaFolder.encrypting.tellMediaServer().catch((err: unknown) => {
      logger.error(
        { err },
        'the state file of the media folder cannot be written; no media is served',
      );
    });
    const base = { config, databaseUrl, options, db, clock };
    const boot: Boot = { ...base, providers, deletionLog, mediaFolder, broker, state };

    if (serves('worker')) await startWorker(boot);
    if (serves('api')) await startApi(boot);
  } catch (err) {
    await stop().catch((cleanup: unknown) => logger.error({ err: cleanup }, 'cleanup failed'));
    throw err;
  }

  return started(state.http, stop);
}
