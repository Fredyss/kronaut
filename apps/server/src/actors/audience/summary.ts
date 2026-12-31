import { type AccessScope, audienceGranted, encodePublicId, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { accountInScope } from '../../access/post-access/reads.ts';
import { iso } from '../../base/http/time.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { audienceProviders } from '../../records/audience/due.ts';
import { readSince } from '../../records/audience/schedule.ts';
import type { AudienceSummary } from './dto.ts';
import { audienceComments, STATE } from './select.ts';

export interface Asker {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
}

// Every connected channel of a network whose comments Kronaut can read, that the caller can see.
export async function audienceChannels(
  trx: TenantDb,
  providers: ProviderRegistry,
  { workspaceId, scope, now }: Asker,
) {
  const ids = audienceProviders(providers);
  if (ids.length === 0) return [];
  let query = trx
    .selectFrom('social_accounts as a')
    .leftJoinLateral(
      (eb) =>
        eb
          .selectFrom('post_destinations as d')
          .innerJoin('posts as p', (join) =>
            join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
          )
          .leftJoin('audience_reads as r', (join) =>
            join
              .onRef('r.workspace_id', '=', 'd.workspace_id')
              .onRef('r.destination_id', '=', 'd.id'),
          )
          .select((live) => [
            live.fn.countAll<string>().as('live_posts'),
            live.fn.max('r.last_complete_at').as('last_read_at'),
            sql<boolean | null>`bool_or(r.last_outcome = 'reconnect')`.as('refused'),
          ])
          .whereRef('d.workspace_id', '=', 'a.workspace_id')
          .whereRef('d.social_account_id', '=', 'a.id')
          .where('d.published_at', '>', toDate(readSince(now)))
          .where('p.deleted_at', 'is', null)
          .where(sql<boolean>`r.last_outcome is distinct from 'post_gone'`)
          .as('live'),
      (join) => join.onTrue(),
    )
    .select(['a.id', 'a.provider', 'a.display_name', 'a.status', 'a.capabilities'])
    .select(['live.live_posts', 'live.last_read_at', 'live.refused'])
    .where('a.workspace_id', '=', workspaceId)
    .where('a.provider', 'in', ids)
    .where('a.status', '<>', 'disconnected');
  if (scope !== null) query = query.where(accountInScope(scope));
  const rows = await query.orderBy('a.display_name').orderBy('a.id').execute();
  return rows.map((row) => {
    const audience = providers.get(row.provider)?.manifest.audience;
    const granted = audience !== undefined && audienceGranted(audience, row.capabilities);
    return {
      id: row.id,
      provider: row.provider,
      label: row.display_name,
      reconnect: row.status !== 'active' || !granted || row.refused === true,
      readable: row.status === 'active' && granted,
      livePosts: Number(row.live_posts ?? 0),
      lastReadAt: row.last_read_at,
    };
  });
}

export async function audienceSummary(
  trx: TenantDb,
  providers: ProviderRegistry,
  asker: Asker,
): Promise<AudienceSummary> {
  const { count } = await audienceComments(trx, asker.workspaceId, asker.scope)
    .where(STATE, '=', 'new')
    .select((eb) => eb.fn.countAll<string>().as('count'))
    .executeTakeFirstOrThrow();
  const channels = await audienceChannels(trx, providers, asker);
  return {
    new: Number(count),
    channels: channels.map((channel) => ({
      accountId: encodePublicId('socialAccount', channel.id),
      provider: channel.provider,
      accountLabel: channel.label,
      reconnect: channel.reconnect,
      livePosts: channel.livePosts,
      lastReadAt: iso(channel.lastReadAt),
    })),
  };
}
