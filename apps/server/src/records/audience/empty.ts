import type { DB, TenantDb } from '@kronaut/db';
import { type ExpressionBuilder, sql } from 'kysely';

export type EmptiedReason =
  'gone' | 'not_seen' | 'post_gone' | 'post_deleted' | 'channel_wiped' | 'removed';

export type Which =
  | { readonly by: 'comment'; readonly ids: readonly string[] }
  | { readonly by: 'destination'; readonly destinationId: string }
  | { readonly by: 'post'; readonly postId: string }
  | { readonly by: 'channel'; readonly accountId: string }
  | { readonly by: 'last_seen'; readonly provider: string; readonly before: Date };

function matches(eb: ExpressionBuilder<DB, 'audience_comments'>, which: Which) {
  switch (which.by) {
    case 'comment':
      return eb('id', '=', sql<string>`any(${[...which.ids]}::uuid[])`);
    case 'destination':
      return eb('destination_id', '=', which.destinationId);
    case 'post':
      return eb('destination_id', 'in', (qb) =>
        qb
          .selectFrom('post_destinations as d')
          .select('d.id')
          .whereRef('d.workspace_id', '=', 'audience_comments.workspace_id')
          .where('d.post_id', '=', which.postId),
      );
    case 'channel':
      return eb('social_account_id', '=', which.accountId);
    case 'last_seen':
      return eb.and([
        eb('seen_at', '<=', which.before),
        eb('social_account_id', 'in', (qb) =>
          qb
            .selectFrom('social_accounts as a')
            .select('a.id')
            .whereRef('a.workspace_id', '=', 'audience_comments.workspace_id')
            .where('a.provider', '=', which.provider),
        ),
      ]);
  }
}

// The only place that empties a comment. The database clears the text, the author and the network's ids with it.
export async function empty(
  trx: TenantDb,
  workspaceId: string,
  which: Which,
  reason: EmptiedReason,
): Promise<number> {
  const rows = await trx
    .selectFrom('audience_comments')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('emptied_at', 'is', null)
    .where((eb) => matches(eb, which))
    .orderBy('id')
    .forUpdate()
    .execute();
  if (rows.length === 0) return 0;
  await trx
    .updateTable('audience_comments')
    .set({ emptied_at: sql<Date>`now()`, emptied_reason: reason })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', sql<string>`any(${rows.map(({ id }) => id)}::uuid[])`)
    .execute();
  return rows.length;
}
