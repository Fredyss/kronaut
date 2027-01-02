import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import {
  DATA_DELETED,
  DATA_DELETION_REQUESTED,
  RECONNECTED,
} from '../../../access/channels/retention-rules.ts';
import type { LoggedWipe } from '../../../infrastructure/deletion-log/read.ts';

export interface ChannelBack {
  readonly workspaceId: string;
  readonly id: string;
  readonly provider: string;
  readonly at: Temporal.Instant;
  readonly doubt: 'reconnected' | 'old' | null;
}

// The audit log tells whether the database knows of a deletion, and is kept this long.
const AUDIT_DAYS = 400;

// The channel is still empty, or the database knows the deletion itself or a later one.
async function unknownTo(db: Database, entry: LoggedWipe): Promise<ChannelBack[]> {
  const { workspaceId, requestId, channelIds, deletedAt } = entry;
  const at = Temporal.Instant.from(deletedAt);
  const rows = await db.withTenant(workspaceId, { kind: 'cli' }, (trx) =>
    trx
      .selectFrom('social_accounts as a')
      .select((eb) => [
        'a.id',
        'a.provider',
        eb
          .exists(
            eb
              .selectFrom('audit_events as e')
              .select('e.id')
              .where('e.workspace_id', '=', workspaceId)
              .whereRef('e.resource_id', '=', 'a.id')
              .where('e.action', '=', RECONNECTED)
              .where('e.occurred_at', '>=', sql<Date>`${deletedAt}::timestamptz`),
          )
          .as('reconnected'),
      ])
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
                  known('e.occurred_at', '>=', sql<Date>`${deletedAt}::timestamptz`),
                ]),
              ),
          ),
        ),
      )
      .orderBy('a.id')
      .execute(),
  );
  const oldest = Temporal.Now.instant().subtract({ hours: AUDIT_DAYS * 24 });
  const old = Temporal.Instant.compare(at, oldest) < 0;
  return rows.map(({ id, provider, reconnected }) => ({
    workspaceId,
    id,
    provider,
    at,
    doubt: reconnected ? 'reconnected' : old ? 'old' : null,
  }));
}

// Each channel once, with its latest deletion.
export async function channelsBack(
  db: Database,
  entries: readonly LoggedWipe[],
): Promise<ChannelBack[]> {
  const found = new Map<string, ChannelBack>();
  for (const entry of entries) {
    for (const channel of await unknownTo(db, entry)) {
      const other = found.get(channel.id);
      if (other === undefined || Temporal.Instant.compare(channel.at, other.at) > 0) {
        found.set(channel.id, channel);
      }
    }
  }
  return [...found.values()];
}
