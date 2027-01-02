import { type CronItem, type ParsedCronItem, parseCronItems } from 'graphile-worker';
import { CRON_TASKS, type CronTask, DAY_MS } from './cron-tasks.ts';
import { MEDIA_CHECK_KEY, STORED_FILES_QUEUE } from './media-jobs.ts';

const CRON_ITEMS: readonly CronItem[] = [
  {
    task: CRON_TASKS.accountCapabilitiesRefresh,
    identifier: CRON_TASKS.accountCapabilitiesRefresh,
    match: '37 4 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.analyticsPull,
    identifier: CRON_TASKS.analyticsPull,
    match: '11,26,41,56 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.apiVersionSunset,
    identifier: CRON_TASKS.apiVersionSunset,
    match: '7 5 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.attemptRetention,
    identifier: CRON_TASKS.attemptRetention,
    match: '57 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.auditMaintenance,
    identifier: CRON_TASKS.auditMaintenance,
    match: '17 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.credentialRefresh,
    identifier: CRON_TASKS.credentialRefresh,
    match: '*/5 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.credentialRetention,
    identifier: CRON_TASKS.credentialRetention,
    match: '51 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.damagedFiles,
    identifier: CRON_TASKS.damagedFiles,
    match: '14 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.evergreenFill,
    identifier: CRON_TASKS.evergreenFill,
    match: '41 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.idempotencyRetention,
    identifier: CRON_TASKS.idempotencyRetention,
    match: '33 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.instanceRetention,
    identifier: CRON_TASKS.instanceRetention,
    match: '29 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.mediaCheck,
    identifier: CRON_TASKS.mediaCheck,
    match: '11 2 * * *',
    options: {
      backfillPeriod: DAY_MS,
      maxAttempts: 1,
      queueName: STORED_FILES_QUEUE,
      jobKey: MEDIA_CHECK_KEY,
    },
  },
  {
    task: CRON_TASKS.mediaClearing,
    identifier: CRON_TASKS.mediaClearing,
    match: '3 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.mediaEncrypt,
    identifier: CRON_TASKS.mediaEncrypt,
    match: '27 1 * * *',
    options: {
      backfillPeriod: DAY_MS,
      maxAttempts: 1,
      queueName: STORED_FILES_QUEUE,
      jobKey: CRON_TASKS.mediaEncrypt,
    },
  },
  {
    task: CRON_TASKS.mediaGc,
    identifier: CRON_TASKS.mediaGc,
    match: '23 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.notificationEmail,
    identifier: CRON_TASKS.notificationEmail,
    match: '* * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.notificationRetention,
    identifier: CRON_TASKS.notificationRetention,
    match: '43 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.oauthGrantSweep,
    identifier: CRON_TASKS.oauthGrantSweep,
    match: '13 4 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.postRetention,
    identifier: CRON_TASKS.postRetention,
    match: '37 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.publishDueSweep,
    identifier: CRON_TASKS.publishDueSweep,
    match: '* * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.publishLeaseReaper,
    identifier: CRON_TASKS.publishLeaseReaper,
    match: '* * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.publishReconcile,
    identifier: CRON_TASKS.publishReconcile,
    match: '*/10 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.rssPoll,
    identifier: CRON_TASKS.rssPoll,
    match: '4,19,34,49 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.seriesAdvance,
    identifier: CRON_TASKS.seriesAdvance,
    match: '*/5 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.shortLinkClicks,
    identifier: CRON_TASKS.shortLinkClicks,
    match: '8,23,38,53 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.tzRecompute,
    identifier: CRON_TASKS.tzRecompute,
    match: '7 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.unownedFiles,
    identifier: CRON_TASKS.unownedFiles,
    match: '49 4 * * *',
    options: {
      backfillPeriod: DAY_MS,
      maxAttempts: 1,
      queueName: STORED_FILES_QUEUE,
      jobKey: CRON_TASKS.unownedFiles,
    },
  },
  {
    task: CRON_TASKS.webhookDelivery,
    identifier: CRON_TASKS.webhookDelivery,
    match: '* * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.webhookRetention,
    identifier: CRON_TASKS.webhookRetention,
    match: '47 3 * * *',
    options: { backfillPeriod: DAY_MS, maxAttempts: 3 },
  },
  {
    task: CRON_TASKS.workspaceDeletion,
    identifier: CRON_TASKS.workspaceDeletion,
    match: '31 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
  {
    task: CRON_TASKS.workspaceExportCleanup,
    identifier: CRON_TASKS.workspaceExportCleanup,
    match: '53 * * * *',
    options: { backfillPeriod: 0, maxAttempts: 1 },
  },
];

function registeredItems(email: boolean): CronItem[] {
  return CRON_ITEMS.filter((item) => email || item.task !== CRON_TASKS.notificationEmail);
}

export function cronItems(email: boolean): ParsedCronItem[] {
  return parseCronItems(registeredItems(email));
}

export function cronTasks(email: boolean): CronTask[] {
  return registeredItems(email).map((item) => item.task as CronTask);
}
