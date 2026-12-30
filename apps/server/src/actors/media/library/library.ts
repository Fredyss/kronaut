import { storedDoc } from '@kronaut/compose';
import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { excerptOf, loadMains } from '../../../access/post-access/reads.ts';
import { cursorAfter, cursorPageFields } from '../../../base/http/cursor-page.ts';
import { issueDetails } from '../../../base/http/input.ts';
import { invalid } from '../../../base/http/issues.ts';
import { iso } from '../../../base/http/time.ts';
import { PostSummarySchema } from '../../../flow/posts/read/dto.ts';
import { frozenWith, postsUsing } from '../../../records/original-availability/use.ts';
import type { MediaSigner } from '../access.ts';
import type { AssetTarget } from '../media-audit.ts';
import { LibraryAssetSchema, PREVIEW_COLUMNS, withPreviews } from '../preview.ts';

export const LIBRARY_DEFAULT_LIMIT = 50;
export const LIBRARY_MAX_LIMIT = 100;
export const USAGE_MAX_POSTS = 50;

const LibraryItemSchema = LibraryAssetSchema.extend({
  usageCount: z.number().int().nonnegative(),
  brandImage: z.boolean(),
});

export const LibraryPageSchema = z.object({
  items: z.array(LibraryItemSchema),
  nextCursor: z.string().nullable(),
});

export const UsageSchema = z.object({
  items: z.array(
    z.object({
      postId: z.string(),
      title: z.string().nullable(),
      excerpt: z.string(),
      publishSummary: PostSummarySchema.shape.publishSummary,
      scheduledAt: z.iso.datetime().nullable(),
      links: z.array(z.object({ provider: z.string(), url: z.string() })),
    }),
  ),
});

type LibraryPage = z.output<typeof LibraryPageSchema>;
type Usage = z.output<typeof UsageSchema>;

const LibraryQuery = z.strictObject({
  kind: z.enum(['image', 'video']).optional(),
  ...cursorPageFields(LIBRARY_MAX_LIMIT),
});

export interface LibraryFilter {
  readonly kind: 'image' | 'video' | null;
  readonly after: string | null;
  readonly limit: number;
}

export function libraryFilter(query: Readonly<Record<string, string | undefined>>): LibraryFilter {
  const present = Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined));
  const parsed = LibraryQuery.safeParse(present);
  if (!parsed.success) throw invalid(issueDetails('query', parsed.error));
  const { kind, cursor, limit } = parsed.data;
  const after = cursorAfter('media', cursor);
  return { kind: kind ?? null, after, limit: limit ?? LIBRARY_DEFAULT_LIMIT };
}

export interface LibraryScope {
  readonly signer: MediaSigner;
  readonly workspaceId: string;
}

export async function listLibrary(
  trx: TenantDb,
  { signer, workspaceId }: LibraryScope,
  filter: LibraryFilter,
): Promise<LibraryPage> {
  let query = trx
    .selectFrom('media_assets as m')
    .select(PREVIEW_COLUMNS.map((column) => `m.${column}` as const))
    .select(
      sql<string>`(SELECT count(*) FROM (${postsUsing(sql.ref('m.workspace_id'), sql.ref('m.id'))}) u)`.as(
        'usage_count',
      ),
    )
    .select(
      sql<boolean>`EXISTS (SELECT 1 FROM brand_images b WHERE b.workspace_id = m.workspace_id AND b.media_asset_id = m.id)`.as(
        'brand_image',
      ),
    )
    .where('m.workspace_id', '=', workspaceId)
    .where('m.in_library', '=', true)
    .where('m.deleted_at', 'is', null)
    .where('m.state', 'in', ['ready', 'processing'])
    .where('m.duplicate_of_id', 'is', null);
  if (filter.kind !== null) query = query.where('m.kind', '=', filter.kind);
  if (filter.after !== null) query = query.where('m.id', '<', filter.after);
  const rows = await query
    .orderBy('m.id', 'desc')
    .limit(filter.limit + 1)
    .execute();
  const page = rows.slice(0, filter.limit);
  const last = page.at(-1);
  const assets = await withPreviews(trx, signer, workspaceId, page);
  return {
    items: assets.map((asset, index) => ({
      ...asset,
      usageCount: Number(page[index]?.usage_count ?? 0),
      brandImage: page[index]?.brand_image ?? false,
    })),
    nextCursor:
      rows.length > filter.limit && last !== undefined ? encodePublicId('media', last.id) : null,
  };
}

async function linksOf(
  trx: TenantDb,
  { workspaceId, mediaId }: AssetTarget,
  postIds: readonly string[],
) {
  const rows = await trx
    .selectFrom('post_destinations as d')
    .select(['d.id', 'd.post_id', 'd.provider', 'd.remote_url'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.post_id', 'in', postIds)
    .where('d.remote_url', 'is not', null)
    .where(frozenWith(mediaId))
    .orderBy('d.id')
    .execute();
  return Map.groupBy(rows, (row) => row.post_id);
}

export async function usageOf(trx: TenantDb, workspaceId: string, mediaId: string): Promise<Usage> {
  const posts = await trx
    .selectFrom('posts as p')
    .select(['p.id', 'p.title', 'p.publish_summary'])
    .select((eb) =>
      eb
        .selectFrom('post_destinations as d')
        .select((inner) => inner.fn.min('d.scheduled_at').as('first_at'))
        .whereRef('d.workspace_id', '=', 'p.workspace_id')
        .whereRef('d.post_id', '=', 'p.id')
        .as('scheduled_at'),
    )
    .where('p.workspace_id', '=', workspaceId)
    .where(sql<boolean>`p.id IN (${postsUsing(sql.val(workspaceId), sql.val(mediaId))})`)
    .orderBy('p.created_at', 'desc')
    .orderBy('p.id', 'desc')
    .limit(USAGE_MAX_POSTS)
    .execute();
  if (posts.length === 0) return { items: [] };
  const ids = posts.map((post) => post.id);
  const mains = await loadMains(trx, workspaceId, ids);
  const links = await linksOf(trx, { workspaceId, mediaId }, ids);
  const mainOf = new Map(mains.map((main) => [main.post_id, main]));
  return UsageSchema.parse({
    items: posts.map((post) => {
      const main = mainOf.get(post.id);
      return {
        postId: encodePublicId('post', post.id),
        title: post.title,
        excerpt: main === undefined ? '' : excerptOf(storedDoc(main.doc)),
        publishSummary: post.publish_summary,
        scheduledAt: iso(post.scheduled_at),
        links: (links.get(post.id) ?? []).map((d) => ({ provider: d.provider, url: d.remote_url })),
      };
    }),
  });
}
