export const CRON_TASKS = {
  accountCapabilitiesRefresh: 'account_capabilities_refresh',
  analyticsPull: 'analytics_pull',
  apiVersionSunset: 'api_version_sunset',
  attemptRetention: 'attempt_retention',
  auditMaintenance: 'audit_maintenance',
  credentialRefresh: 'credential_refresh',
  credentialRetention: 'credential_retention',
  damagedFiles: 'damaged_files',
  evergreenFill: 'evergreen_fill',
  idempotencyRetention: 'idempotency_retention',
  instanceRetention: 'instance_retention',
  mediaCheck: 'media_check',
  mediaClearing: 'media_clearing',
  mediaGc: 'media_gc',
  notificationEmail: 'notification_email',
  notificationRetention: 'notification_retention',
  oauthGrantSweep: 'oauth_grant_sweep',
  postRetention: 'post_retention',
  publishDueSweep: 'publish_due_sweep',
  publishLeaseReaper: 'publish_lease_reaper',
  publishReconcile: 'publish_reconcile',
  rssPoll: 'rss_poll',
  seriesAdvance: 'series_advance',
  shortLinkClicks: 'short_link_clicks',
  tzRecompute: 'tz_recompute',
  webhookDelivery: 'webhook_delivery',
  webhookRetention: 'webhook_retention',
  workspaceDeletion: 'workspace_deletion',
  workspaceExportCleanup: 'workspace_export_cleanup',
} as const;

export type CronTask = (typeof CRON_TASKS)[keyof typeof CRON_TASKS];

export const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

export const CRON_INTERVAL_MS: Readonly<Record<CronTask, number>> = {
  [CRON_TASKS.accountCapabilitiesRefresh]: DAY_MS,
  [CRON_TASKS.analyticsPull]: 15 * MINUTE_MS,
  [CRON_TASKS.apiVersionSunset]: DAY_MS,
  [CRON_TASKS.attemptRetention]: DAY_MS,
  [CRON_TASKS.auditMaintenance]: DAY_MS,
  [CRON_TASKS.credentialRefresh]: 5 * MINUTE_MS,
  [CRON_TASKS.credentialRetention]: DAY_MS,
  [CRON_TASKS.damagedFiles]: 60 * MINUTE_MS,
  [CRON_TASKS.evergreenFill]: 60 * MINUTE_MS,
  [CRON_TASKS.idempotencyRetention]: DAY_MS,
  [CRON_TASKS.instanceRetention]: DAY_MS,
  [CRON_TASKS.mediaCheck]: DAY_MS,
  [CRON_TASKS.mediaClearing]: 60 * MINUTE_MS,
  [CRON_TASKS.mediaGc]: 60 * MINUTE_MS,
  [CRON_TASKS.notificationEmail]: MINUTE_MS,
  [CRON_TASKS.notificationRetention]: DAY_MS,
  [CRON_TASKS.oauthGrantSweep]: DAY_MS,
  [CRON_TASKS.postRetention]: DAY_MS,
  [CRON_TASKS.publishDueSweep]: MINUTE_MS,
  [CRON_TASKS.publishLeaseReaper]: MINUTE_MS,
  [CRON_TASKS.publishReconcile]: 10 * MINUTE_MS,
  [CRON_TASKS.rssPoll]: 15 * MINUTE_MS,
  [CRON_TASKS.seriesAdvance]: 5 * MINUTE_MS,
  [CRON_TASKS.shortLinkClicks]: 15 * MINUTE_MS,
  [CRON_TASKS.tzRecompute]: 60 * MINUTE_MS,
  [CRON_TASKS.webhookDelivery]: MINUTE_MS,
  [CRON_TASKS.webhookRetention]: DAY_MS,
  [CRON_TASKS.workspaceDeletion]: 60 * MINUTE_MS,
  [CRON_TASKS.workspaceExportCleanup]: 60 * MINUTE_MS,
};

// Of the tasks that end by themselves after a while.
export const CRON_LIMIT_MS = {
  [CRON_TASKS.mediaCheck]: 60 * MINUTE_MS,
  [CRON_TASKS.mediaClearing]: 5 * MINUTE_MS,
} as const satisfies Partial<Record<CronTask, number>>;
