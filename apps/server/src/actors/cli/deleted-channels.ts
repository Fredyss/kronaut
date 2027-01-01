import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { DATA_DELETED, DATA_DELETION_REQUESTED } from '../../access/channels/retention-rules.ts';
import type { LoggedWipe } from '../../infrastructure/deletion-log/read.ts';

export interface ChannelBack {
  readonly workspaceId: string;
  readonly id: string;
  readonly provider: string;
  readonly at: Temporal.Instant;
  readonly confirmed: boolean;
}

// The audit log tells whether the database knows of a deletion. It is kept for 400 days, and a line can be
// written up to about 30 days after the deletion it names.
const LINE_DAYS = 365;

// The channel is still empty, or the database knows the deletion itself or a later one.
async function unknownTo(db: Database, entry: LoggedWipe): Promise<ChannelBack[]> {
  const { workspaceId, requestId, channelIds, at, confirmed } = entry;
  const rows = await db.withTenant(workspaceId, { kind: 'cli' }, (trx) =>
    trx
      .selectFrom('social_accounts as a')
      .select(['a.id', 'a.provider'])
      .where('a.workspace_id', '=', workspaceId)
      .where('a.id', 'in', channelIds)
      .where((eb) =>
        eb.not(
          eb.and([
            eb('a.status', '=', 'disconnected'),
            eb('a.status_reason', '=', DATA_DELETION_REQUESTED),
          ]),
        ),
      )
      .where((eb) =>
        eb.not(
          eb.exists(
            eb
              .selectFrom('audit_events as e')
              .select('e.id')
              .where('e.workspace_id', '=', workspaceId)
              .whereRef('e.resource_id', '=', 'a.id')
              .where('e.action', '=', DATA_DELETED)
              .where((known) =>
                known.or([
                  known('e.correlation_id', '=', requestId),
                  known('e.occurred_at', '>=', sql<Date>`${at}::timestamptz`),
                ]),
              ),
          ),
        ),
      )
      .orderBy('a.id')
      .execute(),
  );
  return rows.map((row) => ({ ...row, workspaceId, at: Temporal.Instant.from(at), confirmed }));
}

export async function channelsBack(
  db: Database,
  entries: readonly LoggedWipe[],
): Promise<ChannelBack[]> {
  const oldest = Temporal.Now.instant().subtract({ hours: LINE_DAYS * 24 });
  const found = new Map<string, ChannelBack>();
  for (const entry of entries) {
    if (Temporal.Instant.compare(entry.at, oldest) < 0) continue;
    for (const channel of await unknownTo(db, entry)) {
      if (!found.get(channel.id)?.confirmed) found.set(channel.id, channel);
    }
  }
  return [...found.values()];
}
