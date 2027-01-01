import type { Database } from '@kronaut/db';
import { createHttpClient } from '@kronaut/egress';
import type { TaskList } from 'graphile-worker';
import type { Logger } from 'pino';
import { refreshCapabilities } from './access/channels/capabilities-refresh.ts';
import { purgeDisconnectedCredentials } from './access/channels/retention.ts';
import { fillEvergreen } from './actors/evergreen/fill.ts';
import { mediaCheckTask } from './actors/media/check/task.ts';
import { clearVideos } from './actors/media/clearing/task.ts';
import { mediaEncryptTask } from './actors/media/encrypt/task.ts';
import { collectMedia, type MediaGcDeps } from './actors/media/gc.ts';
import { unownedFilesTask } from './actors/media/unowned/task.ts';
import { mediaFiles } from './actors/media/workspace-files.ts';
import { feedCheckTask } from './actors/rss-feeds/check.ts';
import { RSS_EGRESS } from './actors/rss-feeds/fetch.ts';
import { pollFeeds } from './actors/rss-feeds/poll.ts';
import { advanceSeries } from './actors/series/advance.ts';
import { countDamagedFiles } from './actors/system/damaged-files.ts';
import { purgeInstanceRetention } from './actors/system/instance-retention.ts';
import { checkApiVersionSunsets } from './actors/system/sunset.ts';
import { type DeletionTaskDeps, finishDeletions } from './actors/workspace-deletion/tasks.ts';
import { type CleanUpDeps, cleanUpExports } from './actors/workspace-export/clean-up.ts';
import { workspaceExportFiles } from './actors/workspace-export/workspace-files.ts';
import type { BrokerClient } from './base/broker/client.ts';
import { eraseDeletedPosts } from './flow/posts/draft/erase-deleted.ts';
import { recomputeTimes } from './flow/posts/schedule/tz-recompute.ts';
import { revokeDeadGrants } from './identity/auth/oauth/connected/dead-grants.ts';
import { deliverWebhooks } from './identity/webhooks/delivery/deliver.ts';
import { purgeWebhookEvents } from './identity/webhooks/retention.ts';
import type { DeletionLog } from './infrastructure/deletion-log/log.ts';
import { maintainAuditPartitions } from './infrastructure/jobs/audit-maintenance.ts';
import { recordCronRun } from './infrastructure/jobs/cron-run.ts';
import { CRON_TASKS, type CronTask } from './infrastructure/jobs/cron-tasks.ts';
import { purgeIdempotencyKeys } from './infrastructure/jobs/idempotency-retention.ts';
import { JOBS } from './infrastructure/jobs/jobs.ts';
import type { Encrypting } from './infrastructure/media-keys/media-folder.ts';
import { pullAnalytics } from './records/analytics/pull.ts';
import { type EmailDeps, emailNotifications } from './records/notifications/email.ts';
import { purgeNotifications } from './records/notifications/retention.ts';
import { purgeAttempts } from './records/sends/attempt-retention.ts';
import { pullClicks } from './records/short-links/click-sweep.ts';
import { removeUnusedLogos } from './steps/brands/style/unused-logos.ts';
import { refreshExpiring } from './steps/publish/refresh-sweep.ts';
import { reapLeases, reconcile, type SweepDeps, sweepDue } from './steps/publish/sweeps.ts';

export type CronDeps = SweepDeps &
  MediaGcDeps &
  CleanUpDeps & {
    readonly deletionLog: DeletionLog;
    readonly broker: BrokerClient;
    readonly encrypting: Encrypting;
  };

function deletionDeps(db: Database, sweeps: CronDeps): DeletionTaskDeps {
  const { logger, providers, broker, deletionLog: log } = sweeps;
  const files = [mediaFiles(sweeps), workspaceExportFiles(sweeps.exportFiles)];
  return { db, logger, providers, broker, log, files };
}

function recorded(db: Database, task: CronTask, run: () => Promise<string>) {
  return async () => {
    await recordCronRun(db, task, run);
  };
}

function emailTask(db: Database, email: EmailDeps | null): TaskList {
  if (email === null) return {};
  const task = CRON_TASKS.notificationEmail;
  return { [task]: recorded(db, task, () => emailNotifications(email)) };
}

// One clean-up that fails doesn't keep the other from running, and the run still counts as failed.
async function cleanMedia(db: Database, sweeps: CronDeps): Promise<string> {
  const runs = await Promise.allSettled([collectMedia(db, sweeps), removeUnusedLogos(sweeps)]);
  const details = runs.map((run) => (run.status === 'fulfilled' ? run.value : String(run.reason)));
  if (runs.some((run) => run.status === 'rejected')) throw new Error(details.join(' '));
  return details.join(' ');
}

function storedFileTasks(db: Database, sweeps: CronDeps): TaskList {
  return {
    [CRON_TASKS.damagedFiles]: recorded(db, CRON_TASKS.damagedFiles, () =>
      countDamagedFiles(sweeps),
    ),
    [CRON_TASKS.mediaCheck]: mediaCheckTask({ ...sweeps, db }),
    [CRON_TASKS.mediaClearing]: async (_payload, { abortSignal }) => {
      await recordCronRun(db, CRON_TASKS.mediaClearing, () => clearVideos(sweeps, abortSignal));
    },
    [CRON_TASKS.mediaEncrypt]: mediaEncryptTask({ ...sweeps, db }),
    [CRON_TASKS.mediaGc]: recorded(db, CRON_TASKS.mediaGc, () => cleanMedia(db, sweeps)),
    [CRON_TASKS.unownedFiles]: unownedFilesTask({ ...sweeps, db }),
  };
}

function outsideTasks(db: Database, logger: Logger, sweeps: CronDeps): TaskList {
  const webhooks = { db, logger, broker: sweeps.broker, now: sweeps.now };
  return {
    [CRON_TASKS.shortLinkClicks]: recorded(db, CRON_TASKS.shortLinkClicks, () =>
      pullClicks(sweeps),
    ),
    [CRON_TASKS.webhookDelivery]: recorded(db, CRON_TASKS.webhookDelivery, () =>
      deliverWebhooks(webhooks),
    ),
    [CRON_TASKS.webhookRetention]: recorded(db, CRON_TASKS.webhookRetention, () =>
      purgeWebhookEvents(webhooks),
    ),
  };
}

export function cronTaskList(
  db: Database,
  logger: Logger,
  sweeps: CronDeps,
  email: EmailDeps | null = null,
): TaskList {
  return {
    ...emailTask(db, email),
    [CRON_TASKS.accountCapabilitiesRefresh]: async () => {
      await recordCronRun(db, CRON_TASKS.accountCapabilitiesRefresh, () =>
        refreshCapabilities(sweeps),
      );
    },
    [CRON_TASKS.analyticsPull]: async () => {
      await recordCronRun(db, CRON_TASKS.analyticsPull, () => pullAnalytics(sweeps));
    },
    [CRON_TASKS.apiVersionSunset]: async () => {
      await recordCronRun(db, CRON_TASKS.apiVersionSunset, async () =>
        checkApiVersionSunsets(sweeps.providers, logger, sweeps.now()),
      );
    },
    [CRON_TASKS.attemptRetention]: recorded(db, CRON_TASKS.attemptRetention, () =>
      purgeAttempts(sweeps),
    ),
    [CRON_TASKS.auditMaintenance]: async () => {
      await recordCronRun(db, CRON_TASKS.auditMaintenance, () =>
        maintainAuditPartitions(db, logger),
      );
    },
    [CRON_TASKS.credentialRefresh]: async () => {
      await recordCronRun(db, CRON_TASKS.credentialRefresh, () => refreshExpiring(sweeps));
    },
    [CRON_TASKS.credentialRetention]: async () => {
      await recordCronRun(db, CRON_TASKS.credentialRetention, () =>
        purgeDisconnectedCredentials(sweeps),
      );
    },
    [CRON_TASKS.evergreenFill]: recorded(db, CRON_TASKS.evergreenFill, () => fillEvergreen(sweeps)),
    [CRON_TASKS.idempotencyRetention]: recorded(db, CRON_TASKS.idempotencyRetention, () =>
      purgeIdempotencyKeys({ db, logger }),
    ),
    [CRON_TASKS.instanceRetention]: recorded(db, CRON_TASKS.instanceRetention, () =>
      purgeInstanceRetention(db),
    ),
    ...storedFileTasks(db, sweeps),
    [CRON_TASKS.notificationRetention]: recorded(db, CRON_TASKS.notificationRetention, () =>
      purgeNotifications(sweeps),
    ),
    [CRON_TASKS.oauthGrantSweep]: recorded(db, CRON_TASKS.oauthGrantSweep, () =>
      revokeDeadGrants({ db, logger }),
    ),
    [CRON_TASKS.postRetention]: recorded(db, CRON_TASKS.postRetention, () =>
      eraseDeletedPosts(sweeps),
    ),
    [CRON_TASKS.publishDueSweep]: recorded(db, CRON_TASKS.publishDueSweep, () => sweepDue(sweeps)),
    [CRON_TASKS.publishLeaseReaper]: async () => {
      await recordCronRun(db, CRON_TASKS.publishLeaseReaper, () => reapLeases(sweeps));
    },
    [CRON_TASKS.publishReconcile]: async () => {
      await recordCronRun(db, CRON_TASKS.publishReconcile, () => reconcile(sweeps));
    },
    [CRON_TASKS.rssPoll]: recorded(db, CRON_TASKS.rssPoll, () => pollFeeds(sweeps)),
    [JOBS.rss]: feedCheckTask({ ...sweeps, http: createHttpClient(RSS_EGRESS) }),
    [CRON_TASKS.seriesAdvance]: recorded(db, CRON_TASKS.seriesAdvance, () => advanceSeries(sweeps)),
    ...outsideTasks(db, logger, sweeps),
    [CRON_TASKS.tzRecompute]: async () => {
      await recordCronRun(db, CRON_TASKS.tzRecompute, () => recomputeTimes(db, logger));
    },
    [CRON_TASKS.workspaceDeletion]: recorded(db, CRON_TASKS.workspaceDeletion, () =>
      finishDeletions(deletionDeps(db, sweeps)),
    ),
    [CRON_TASKS.workspaceExportCleanup]: recorded(db, CRON_TASKS.workspaceExportCleanup, () =>
      cleanUpExports(sweeps),
    ),
  };
}
