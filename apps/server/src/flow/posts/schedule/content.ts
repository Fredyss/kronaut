import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { PostRef } from '../../../access/post-access/locks.ts';
import type { IssueDetail } from '../../../base/http/errors.ts';
import { takesCover } from '../../../base/providers/channel-rules.ts';
import {
  holdOriginals,
  ORIGINAL_COLUMNS,
  originalOf,
} from '../../../records/original-availability/original.ts';
import { stillDamaged } from '../../../records/original-availability/stored-files.ts';
import { mediaOfPost } from '../../../records/original-availability/use.ts';
import { frozenSkips } from '../../../steps/publish/chain.ts';

async function loadMedia(trx: TenantDb, workspaceId: string, itemIds: readonly string[]) {
  return await trx
    .selectFrom('item_media as m')
    .innerJoin('media_assets as a', (join) =>
      join.onRef('a.workspace_id', '=', 'm.workspace_id').onRef('a.id', '=', 'm.media_asset_id'),
    )
    .leftJoin('media_assets as c', (join) =>
      join.onRef('c.workspace_id', '=', 'm.workspace_id').onRef('c.id', '=', 'm.cover_asset_id'),
    )
    .leftJoin('media_stills as s', (join) =>
      join
        .onRef('s.workspace_id', '=', 'm.workspace_id')
        .onRef('s.image_id', '=', 'm.cover_asset_id')
        .onRef('s.video_id', '=', 'm.media_asset_id'),
    )
    .select([
      'c.id as cover_id',
      'c.sha256 as cover_sha256',
      'c.mime as cover_mime',
      'c.bytes as cover_bytes',
      'c.ai_generated as cover_ai',
      's.at_ms as cover_at_ms',
    ])
    .select([
      'm.item_id',
      'm.alt_text',
      'm.transform',
      'a.id',
      'a.kind',
      'a.sha256',
      'a.mime',
      'a.bytes',
      'a.width',
      'a.height',
      'a.duration_ms',
      'a.ai_generated',
    ])
    .select(ORIGINAL_COLUMNS.map((column) => `a.${column}` as const))
    .where('m.workspace_id', '=', workspaceId)
    .where('m.item_id', 'in', itemIds)
    .orderBy('m.position')
    .execute();
}

export async function loadContent(trx: TenantDb, input: PostRef) {
  const { workspaceId, postId } = input;
  const variants = await trx
    .selectFrom('post_variants')
    .select(['id', 'is_default', 'content_language'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .execute();
  const items = await trx
    .selectFrom('variant_items')
    .select(['id', 'variant_id', 'position', 'role', 'doc', 'doc_schema_v', 'delay_minutes'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('position')
    .execute();
  const ids = items.map((item) => item.id);
  const media = ids.length === 0 ? [] : await loadMedia(trx, workspaceId, ids);
  return { variants, items, media };
}

type Content = Awaited<ReturnType<typeof loadContent>>;
type MediaRow = Content['media'][number];

interface Using {
  readonly index: number;
  readonly variantId: string | null;
  // The network leaves out the parts that this type doesn't take, so their media are never sent.
  readonly postType: PostTypeSpec | undefined;
  // Parts that are live already, so nothing sends their media again.
  readonly live?: ReadonlySet<number> | undefined;
}

export type DamagedMedia = ReadonlySet<string>;

export async function liveParts(
  trx: TenantDb,
  workspaceId: string,
  destinationIds: readonly string[],
): Promise<ReadonlyMap<string, ReadonlySet<number>>> {
  if (destinationIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('destination_items')
    .select(['destination_id', 'position'])
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', 'in', destinationIds)
    .where('state', '=', 'confirmed')
    .execute();
  const byDestination = Map.groupBy(rows, (row) => row.destination_id);
  return new Map(
    [...byDestination].map(([id, parts]) => [id, new Set(parts.map((part) => part.position))]),
  );
}

// For a task: it schedules a post with a damaged file as any other, and the check before the publish decides.
export const LEFT_TO_PUBLISH: DamagedMedia = new Set();

export async function damagedOfPost(
  trx: TenantDb,
  store: MediaStore,
  post: PostRef,
): Promise<DamagedMedia> {
  const mediaIds = [...(await mediaOfPost(trx, post))];
  return await stillDamaged(trx, store, { workspaceId: post.workspaceId, mediaIds });
}

function mediaIssues(row: MediaRow, path: string, covers: boolean, damaged: DamagedMedia) {
  if (originalOf(row) === 'cleared') return [{ path, code: 'media_cleared' }];
  if (damaged.has(row.id)) return [{ path, code: 'media_damaged' }];
  const cover = covers && row.cover_id !== null && damaged.has(row.cover_id);
  return cover ? [{ path: `${path}.cover`, code: 'media_damaged' }] : [];
}

function issuesOf(
  { items, media }: Content,
  { variantId, postType, live }: Omit<Using, 'index'>,
  damaged: DamagedMedia,
): IssueDetail[] {
  const own = items.filter((item) => item.variant_id === variantId);
  const skipped = postType === undefined ? undefined : frozenSkips(postType, own);
  return own.flatMap((item, itemIndex) => {
    if (live?.has(item.position) === true || skipped?.has(item.position) === true) return [];
    const pieces = media.filter((m) => m.item_id === item.id);
    return pieces.flatMap((piece, index) =>
      mediaIssues(piece, `items.${itemIndex}.media.${index}`, takesCover(postType), damaged),
    );
  });
}

export function unusableMedia(
  content: Content,
  destinations: readonly Using[],
  damaged: DamagedMedia,
): IssueDetail[] {
  const fallback = content.variants.find((variant) => variant.is_default)?.id ?? null;
  return destinations.flatMap(({ index, ...using }) =>
    issuesOf(content, { ...using, variantId: using.variantId ?? fallback }, damaged).map(
      ({ path, code }) => ({
        path: `destinations.${index}.${path}`,
        code,
      }),
    ),
  );
}

// Held before the content is read, so no original goes between that read and the commit.
export async function holdPostOriginals(trx: TenantDb, post: PostRef): Promise<void> {
  await holdOriginals(trx, post.workspaceId, [...(await mediaOfPost(trx, post))]);
}

function coverSnapshot(row: MediaRow) {
  if (row.cover_id === null) return {};
  if (row.cover_sha256 === null || row.cover_mime === null || row.cover_bytes === null) {
    throw new Error(`cover ${row.cover_id} is attached but not ready`);
  }
  return {
    cover: {
      assetId: row.cover_id,
      sha256: row.cover_sha256.toString('hex'),
      mime: row.cover_mime,
      bytes: Number(row.cover_bytes),
      aiGenerated: row.cover_ai === true,
      ...(row.cover_at_ms === null ? {} : { atMs: row.cover_at_ms }),
    },
  };
}

export function mediaSnapshot(row: MediaRow) {
  if (row.sha256 === null || row.mime === null || row.bytes === null) {
    throw new Error(`media asset ${row.id} is attached but not ready`);
  }
  return {
    assetId: row.id,
    sha256: row.sha256.toString('hex'),
    kind: row.kind,
    mime: row.mime,
    bytes: Number(row.bytes),
    ...(row.width === null ? {} : { width: row.width }),
    ...(row.height === null ? {} : { height: row.height }),
    ...(row.duration_ms === null ? {} : { durationMs: row.duration_ms }),
    altText: row.alt_text,
    aiGenerated: row.ai_generated,
    transform: row.transform,
    ...coverSnapshot(row),
  };
}
