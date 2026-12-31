import { storedDoc } from '@kronaut/compose';
import { type AccessScope, audienceGranted, encodePublicId, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { accountInScope, excerptOf, loadMains, visibleIn } from '../../access/post-access/reads.ts';
import { iso } from '../../base/http/time.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import type { MediaPreviews } from '../../flow/posts/deps.ts';
import { loadThumbnails } from '../../flow/posts/read/thumbnail.ts';
import { audienceProviders } from '../../records/audience/due.ts';
import { readSince } from '../../records/audience/schedule.ts';
import type { AudiencePostDto, AudienceReading } from './dto.ts';

export interface Viewer {
  readonly providers: ProviderRegistry;
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
  readonly previews: MediaPreviews;
}

async function shownPosts(trx: TenantDb, { workspaceId, previews, now }: Viewer, ids: string[]) {
  if (ids.length === 0) return new Map<string, NonNullable<AudiencePostDto['post']>>();
  const mains = await loadMains(trx, workspaceId, ids);
  const thumbnails = await loadThumbnails(trx, previews, { workspaceId, now, items: mains });
  return new Map(
    mains.map((main) => [
      main.post_id,
      {
        id: encodePublicId('post', main.post_id),
        excerpt: excerptOf(storedDoc(main.doc)),
        thumbnail: thumbnails.get(main.post_id) ?? null,
      },
    ]),
  );
}

interface Read {
  readonly provider: string;
  readonly status: string;
  readonly capabilities: unknown;
  readonly published_at: Date | null;
  readonly last_outcome: string | null;
}

function readingOf(row: Read, { providers, now }: Viewer): AudienceReading {
  if (row.published_at === null || row.published_at <= toDate(readSince(now))) return 'ended';
  if (row.last_outcome === 'post_gone') return 'post_gone';
  const audience = providers.get(row.provider)?.manifest.audience;
  const granted = audience !== undefined && audienceGranted(audience, row.capabilities);
  const readable = granted && row.status === 'active' && row.last_outcome !== 'reconnect';
  return readable ? 'on' : 'reconnect';
}

export type Which =
  | { readonly destinationIds: readonly string[] }
  // Everywhere this post is live, also where nobody has written yet.
  | { readonly postId: string };

// The live posts that comments were written under. The text of a post is left out for a member who may see this
// channel but not each channel the post goes to.
export async function audiencePosts(
  trx: TenantDb,
  viewer: Viewer,
  which: Which,
): Promise<AudiencePostDto[]> {
  const { workspaceId, scope } = viewer;
  const networks = audienceProviders(viewer.providers);
  if (networks.length === 0) return [];
  let query = trx
    .selectFrom('post_destinations as d')
    .innerJoin('posts as p', (join) =>
      join.onRef('p.workspace_id', '=', 'd.workspace_id').onRef('p.id', '=', 'd.post_id'),
    )
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .leftJoin('audience_reads as r', (join) =>
      join.onRef('r.workspace_id', '=', 'd.workspace_id').onRef('r.destination_id', '=', 'd.id'),
    )
    .select(['d.id', 'd.post_id', 'd.social_account_id', 'd.provider', 'd.account_label'])
    .select([
      'a.handle',
      'a.status',
      'a.capabilities',
      'd.remote_url',
      'd.published_at',
      'r.last_complete_at',
    ])
    .select(['r.more_on_network', 'r.last_outcome'])
    .select((scope === null ? sql<boolean>`true` : visibleIn(scope)).as('visible'))
    .where('d.workspace_id', '=', workspaceId)
    .where('d.provider', 'in', networks)
    .where('d.published_at', 'is not', null);
  if (scope !== null) query = query.where(accountInScope(scope));
  query =
    'postId' in which
      ? query.where('d.post_id', '=', which.postId).where('p.deleted_at', 'is', null)
      : query.where('d.id', '=', sql<string>`any(${[...which.destinationIds]}::uuid[])`);
  const rows = await query.orderBy('d.created_at').orderBy('d.id').execute();
  const visible = rows.filter((row) => row.visible).map((row) => row.post_id);
  const posts = await shownPosts(trx, viewer, [...new Set(visible)]);
  return rows.map((row) => ({
    destinationId: encodePublicId('destination', row.id),
    accountId: encodePublicId('socialAccount', row.social_account_id),
    provider: row.provider,
    accountLabel: row.account_label,
    accountHandle: row.handle,
    url: row.remote_url,
    publishedAt: iso(row.published_at),
    lastReadAt: iso(row.last_complete_at),
    reading: readingOf(row, viewer),
    more: row.more_on_network ?? false,
    post: (row.visible ? posts.get(row.post_id) : undefined) ?? null,
  }));
}
