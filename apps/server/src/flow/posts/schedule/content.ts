import type { PostTypeSpec } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { PostRef } from '../../../access/post-access/locks.ts';
import type { IssueDetail } from '../../../base/http/errors.ts';
import {
  holdOriginals,
  ORIGINAL_COLUMNS,
  originalOf,
} from '../../../records/original-availability/original.ts';
import { stillDamaged } from '../../../records/original-availability/stored-files.ts';
import { mediaOfPost } from '../../../records/original-availability/use.ts';
import { frozenSkips } from '../../../steps/publish/chain.ts';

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
  const media =
    items.length === 0
      ? []
      : await trx
          .selectFrom('item_media as m')
          .innerJoin('media_assets as a', (join) =>
            join
              .onRef('a.workspace_id', '=', 'm.workspace_id')
              .onRef('a.id', '=', 'm.media_asset_id'),
          )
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
          .where(
            'm.item_id',
            'in',
            items.map((item) => item.id),
          )
          .orderBy('m.position')
          .execute();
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

function mediaIssue(row: MediaRow, damaged: DamagedMedia): string | null {
  if (originalOf(row) === 'cleared') return 'media_cleared';
  return damaged.has(row.id) ? 'media_damaged' : null;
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
    return pieces.flatMap((piece, index) => {
      const code = mediaIssue(piece, damaged);
      return code === null ? [] : [{ path: `items.${itemIndex}.media.${index}`, code }];
    });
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
  };
}
