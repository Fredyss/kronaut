import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import {
  holdOriginals,
  ORIGINAL_COLUMNS,
  originalOf,
} from '../../../records/original-availability/original.ts';
import type { Moment, Resolving } from '../deps.ts';

// atMs has no use beside mediaId, so a cover that was read from a post can be sent back as it is.
export const CoverInput = z
  .union([
    z.object({ mediaId: z.string() }),
    z.object({
      atMs: z.number().int().min(0).describe('A moment of the video, in milliseconds.'),
    }),
  ])
  .nullable()
  .optional()
  .describe(
    'The picture people see before they play the video, for a video of the main post: an image from the library, or a moment of the video. For a moment Kronaut adds the picture to the media library, which needs media:write for the whole workspace. Networks that take no cover get the video without it; providers list which do.',
  );

type CoverBody = z.output<typeof CoverInput>;

interface MediaWithCover {
  readonly mediaId: string;
  readonly cover?: CoverBody;
}

type ItemList = readonly { readonly media?: readonly MediaWithCover[] | undefined }[];

interface DraftContent {
  readonly items?: ItemList | undefined;
  readonly variants?: readonly { readonly items: ItemList }[] | undefined;
}

export function momentsIn({ items = [], variants = [] }: DraftContent): Moment[] {
  return [...items, ...variants.flatMap((variant) => variant.items)].flatMap(({ media = [] }) =>
    media.flatMap(({ mediaId, cover }) => {
      const videoId = decodePublicId('media', mediaId);
      if (cover == null || 'mediaId' in cover || videoId === null) return [];
      return [{ videoId, atMs: cover.atMs }];
    }),
  );
}

// A saved moment holds its picture, and an AI label being set on any video of the draft may be waiting for that
// picture. So the draft holds all its media first.
export async function holdMedia({ trx, workspaceId }: Resolving, content: DraftContent) {
  if (momentsIn(content).length === 0) return;
  const { items = [], variants = [] } = content;
  const all = [...items, ...variants.flatMap((variant) => variant.items)];
  const ids = all.flatMap(({ media = [] }) =>
    media.flatMap(({ mediaId, cover }) => {
      const image = cover != null && 'mediaId' in cover ? [cover.mediaId] : [];
      return [mediaId, ...image].flatMap((id) => decodePublicId('media', id) ?? []);
    }),
  );
  await holdOriginals(trx, workspaceId, ids);
}

export function takesMoments({ body }: { readonly body: DraftContent }): boolean {
  return momentsIn(body).length > 0;
}

async function libraryImage(trx: TenantDb, workspaceId: string, mediaId: string) {
  const id = decodePublicId('media', mediaId);
  const row =
    id === null
      ? undefined
      : await trx
          .selectFrom('media_assets')
          .select(['id', 'kind', ...ORIGINAL_COLUMNS])
          .where('workspace_id', '=', workspaceId)
          .where('id', '=', id)
          .where('deleted_at', 'is', null)
          // Waits out a concurrent library delete, which holds FOR UPDATE until it commits.
          .forKeyShare()
          .executeTakeFirst();
  if (row === undefined) return { code: 'not_found' };
  if (row.kind !== 'image') return { code: 'not_an_image' };
  const original = originalOf(row);
  if (original === null) return { code: 'not_ready' };
  return original === 'stored' ? { id: row.id } : { code: 'media_cleared' };
}

function loadCovered({ trx, workspaceId }: Resolving, id: string) {
  return trx
    .selectFrom('media_assets')
    .select(['id', 'kind', 'duration_ms', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .executeTakeFirstOrThrow();
}

type Covered = Awaited<ReturnType<typeof loadCovered>>;

async function pictureOf({ trx, stills }: Resolving, video: Covered, atMs: number) {
  if (originalOf(video) === 'cleared') return { code: 'media_cleared' };
  if (video.duration_ms === null || atMs > video.duration_ms) return { code: 'after_the_end' };
  if (stills === undefined) return { code: 'moment_not_supported_here' };
  return await stills.save(trx, { videoId: video.id, atMs });
}

export async function resolveCover(
  resolving: Resolving,
  cover: CoverBody,
  videoId: string,
  path: string,
): Promise<string | null> {
  if (cover == null) return null;
  const { trx, workspaceId, details } = resolving;
  const video = await loadCovered(resolving, videoId);
  if (video.kind !== 'video') {
    details.push({ path, code: 'cover_needs_video' });
    return null;
  }
  const found =
    'mediaId' in cover
      ? { at: 'mediaId', ...(await libraryImage(trx, workspaceId, cover.mediaId)) }
      : { at: 'atMs', ...(await pictureOf(resolving, video, cover.atMs)) };
  if ('id' in found) return found.id;
  details.push({ path: `${path}.${found.at}`, code: found.code });
  return null;
}
