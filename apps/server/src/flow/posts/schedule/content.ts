import type { TenantDb } from '@kronaut/db';
import type { PostRef } from '../../../access/post-access/locks.ts';
import type { IssueDetail } from '../../../base/http/errors.ts';
import {
  holdOriginals,
  ORIGINAL_COLUMNS,
  originalOf,
} from '../../../records/original-availability/original.ts';
import { mediaOfPost } from '../../../records/original-availability/use.ts';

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
}

function clearedPaths({ items, media }: Content, variantId: string | undefined): string[] {
  const own = items.filter((item) => item.variant_id === variantId);
  return own.flatMap((item, itemIndex) => {
    const pieces = media.filter((m) => m.item_id === item.id);
    return pieces.flatMap((piece, index) =>
      originalOf(piece) === 'cleared' ? [`items.${itemIndex}.media.${index}`] : [],
    );
  });
}

export function clearedMedia(content: Content, destinations: readonly Using[]): IssueDetail[] {
  const fallback = content.variants.find((variant) => variant.is_default)?.id;
  return destinations.flatMap(({ index, variantId }) =>
    clearedPaths(content, variantId ?? fallback).map((path) => ({
      path: `destinations.${index}.${path}`,
      code: 'media_cleared',
    })),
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
