import { audienceGranted, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { readSince } from './schedule.ts';

const CHANNEL_READS = 25;
const WORKSPACE_READS = 100;

export interface ReadablePost {
  readonly destinationId: string;
  readonly accountId: string;
}

export function audienceProviders(providers: ProviderRegistry): string[] {
  return providers
    .list()
    .filter(({ manifest }) => manifest.audience !== undefined)
    .map(({ manifest }) => manifest.id);
}

// Whether the network asked to wait. It holds for the whole channel, also for posts that weren't read yet.
function waiting(now: Date) {
  return sql<boolean>`exists (
    select from audience_reads w
      join post_destinations o on o.workspace_id = w.workspace_id and o.id = w.destination_id
     where w.workspace_id = d.workspace_id and o.social_account_id = d.social_account_id
       and w.last_outcome = 'rate_limited' and w.next_read_at > ${now})`;
}

interface Asked {
  readonly workspaceId: string;
  readonly now: Temporal.Instant;
  // Every live post of this channel, instead of those whose time has come.
  readonly accountId?: string;
}

export async function readablePosts(
  trx: TenantDb,
  providers: ProviderRegistry,
  { workspaceId, now, accountId }: Asked,
): Promise<ReadablePost[]> {
  const ids = audienceProviders(providers);
  if (ids.length === 0) return [];
  const at = toDate(now);
  const rows = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .innerJoin('destination_sends as s', (join) =>
      join
        .onRef('s.workspace_id', '=', 'd.workspace_id')
        .onRef('s.destination_id', '=', 'd.id')
        .on('s.position', '=', 0)
        .on('s.state', '=', 'confirmed'),
    )
    .leftJoin('audience_reads as r', (join) =>
      join.onRef('r.workspace_id', '=', 'd.workspace_id').onRef('r.destination_id', '=', 'd.id'),
    )
    .select(['d.id', 'd.social_account_id', 'a.provider', 'a.capabilities'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.published_at', '>', toDate(readSince(now)))
    .where('p.deleted_at', 'is', null)
    .where('a.status', '=', 'active')
    .where('a.provider', 'in', ids)
    .where(sql<boolean>`r.last_outcome is distinct from 'post_gone'`)
    .where(sql<boolean>`not ${waiting(at)}`)
    .where((eb) =>
      accountId === undefined
        ? eb.or([eb('r.next_read_at', 'is', null), eb('r.next_read_at', '<=', at)])
        : eb('d.social_account_id', '=', accountId),
    )
    // A check starts with the posts that could be read, so those that can't don't use up its patience.
    .$if(accountId !== undefined, (query) =>
      query.orderBy('r.failures', (order) => order.asc().nullsFirst()),
    )
    .orderBy(accountId === undefined ? 'r.next_read_at' : 'r.last_complete_at', (order) =>
      order.asc().nullsFirst(),
    )
    .orderBy('d.published_at', 'desc')
    .orderBy('d.id')
    .execute();
  const perChannel = new Map<string, number>();
  return rows
    .filter(({ provider, capabilities, social_account_id }) => {
      const audience = providers.get(provider)?.manifest.audience;
      if (audience === undefined || !audienceGranted(audience, capabilities)) return false;
      const taken = perChannel.get(social_account_id) ?? 0;
      perChannel.set(social_account_id, taken + 1);
      return taken < CHANNEL_READS;
    })
    .slice(0, WORKSPACE_READS)
    .map((row) => ({ destinationId: row.id, accountId: row.social_account_id }));
}
