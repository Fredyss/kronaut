import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';

export interface DueLink {
  readonly destinationId: string;
  readonly hash: Buffer;
  readonly linkId: string;
  readonly publishedAt: Temporal.Instant;
}

export interface ClickScope {
  readonly workspaceId: string;
  readonly now: Temporal.Instant;
}

// A due time a little early still falls before the cron tick a whole number of hours later.
const TICK_SLACK = { minutes: 5 };
const FRESH_HOURS = 24;
const RECENT_HOURS = 7 * 24;
const LAST_READ_HOURS = 90 * 24;

function nextRead(publishedAt: Temporal.Instant, now: Temporal.Instant): Temporal.Instant {
  const age = now.since(publishedAt).total('hours');
  const hours = age < FRESH_HOURS ? 1 : age < RECENT_HOURS ? 6 : 24;
  return now.add({ hours }).subtract(TICK_SLACK);
}

function liveDue(trx: TenantDb, { workspaceId, now }: ClickScope) {
  return trx
    .selectFrom('short_links as s')
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 's.workspace_id').onRef('d.id', '=', 's.destination_id'),
    )
    .where('s.workspace_id', '=', workspaceId)
    .where('s.state', '=', 'ready')
    .where('d.published_at', '>', toDate(now.subtract({ hours: LAST_READ_HOURS })))
    .where((eb) =>
      eb.or([eb('s.clicks_due_at', 'is', null), eb('s.clicks_due_at', '<=', toDate(now))]),
    );
}

export async function dueLinks(
  trx: TenantDb,
  scope: ClickScope,
  limit: number,
): Promise<DueLink[]> {
  const rows = await liveDue(trx, scope)
    .select(['s.destination_id', 's.url_sha256', 's.link_id', 'd.published_at'])
    .orderBy('s.clicks_due_at', (order) => order.asc().nullsFirst())
    .orderBy('s.destination_id')
    .orderBy('s.url_sha256')
    .limit(limit)
    .execute();
  return rows.flatMap((row) =>
    row.link_id === null || row.published_at === null
      ? []
      : [
          {
            destinationId: row.destination_id,
            hash: row.url_sha256,
            linkId: row.link_id,
            publishedAt: Temporal.Instant.fromEpochMilliseconds(row.published_at.getTime()),
          },
        ],
  );
}

function updateLink(trx: TenantDb, workspaceId: string, link: DueLink) {
  return trx
    .updateTable('short_links')
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', link.destinationId)
    .where('url_sha256', '=', link.hash);
}

export async function saveClicks(
  trx: TenantDb,
  { workspaceId, now }: ClickScope,
  link: DueLink,
  clicks: number,
): Promise<void> {
  await updateLink(trx, workspaceId, link)
    .set({
      clicks,
      clicks_read_at: toDate(now),
      clicks_due_at: toDate(nextRead(link.publishedAt, now)),
    })
    .execute();
}

export async function deferLink(
  trx: TenantDb,
  { workspaceId, now }: ClickScope,
  link: DueLink,
  hours: number,
): Promise<void> {
  await updateLink(trx, workspaceId, link)
    .set({ clicks_due_at: toDate(now.add({ hours })) })
    .execute();
}
