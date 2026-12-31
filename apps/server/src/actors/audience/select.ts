import type { AccessScope } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { accountInScope } from '../../access/post-access/reads.ts';

// Whether the channel answered on the network, after the text took the form it has now.
const ANSWERED = sql<boolean>`exists (
  select from audience_comments o
   where o.workspace_id = c.workspace_id and o.parent_id = c.id and o.own and o.emptied_at is null
     and o.written_at >= coalesce(c.changed_at, c.written_at))`;

export const STATE = sql<string>`case when ${ANSWERED} then 'answered'
  when c.done_at is not null then 'done' else 'new' end`;

// What people wrote under the posts a caller can see. The channel's own comments and emptied ones are left out.
export function audienceComments(trx: TenantDb, workspaceId: string, scope: AccessScope | null) {
  const query = trx
    .selectFrom('audience_comments as c')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'c.workspace_id').onRef('a.id', '=', 'c.social_account_id'),
    )
    .innerJoin('post_destinations as d', (join) =>
      join.onRef('d.workspace_id', '=', 'c.workspace_id').onRef('d.id', '=', 'c.destination_id'),
    )
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .where('c.workspace_id', '=', workspaceId)
    .where('c.own', '=', false)
    .where('c.emptied_at', 'is', null)
    .where('p.deleted_at', 'is', null);
  return scope === null ? query : query.where(accountInScope(scope));
}
