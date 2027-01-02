import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type * as z from 'zod';
import type { MediaPreviews } from '../deps.ts';
import type { ThumbnailSchema } from './dto.ts';

export type Thumbnail = z.output<typeof ThumbnailSchema>;

const STEP_SECONDS = 1800;

// The URL ends on a half-hour mark, so a list read again keeps the same URL and the browser its cached picture.
export function thumbnailTtl(now: Temporal.Instant): number {
  const elapsed = Math.floor(now.epochMilliseconds / 1000) % STEP_SECONDS;
  return 2 * STEP_SECONDS - elapsed;
}

interface Covers {
  readonly workspaceId: string;
  readonly now: Temporal.Instant;
  readonly items: readonly { readonly post_id: string; readonly first_media_id: string | null }[];
}

export async function loadThumbnails(
  trx: TenantDb,
  previews: MediaPreviews,
  { workspaceId, items, now }: Covers,
): Promise<Map<string, Thumbnail>> {
  const covers = items.flatMap(({ post_id, first_media_id }) =>
    first_media_id === null ? [] : [{ postId: post_id, mediaId: first_media_id }],
  );
  const ids = [...new Set(covers.map((cover) => cover.mediaId))];
  const found = await previews.find(trx, workspaceId, ids, thumbnailTtl(now));
  return new Map(
    covers.flatMap(({ postId, mediaId }) => {
      const asset = found.get(mediaId);
      if (asset === undefined) return [];
      const { kind, previewUrl: url, durationMs, original } = asset;
      // Without a picture there is still something to say about a file that is gone.
      if (url === null && (original === null || original === 'stored')) return [];
      return [[postId, { kind, url, durationMs, original }] as const];
    }),
  );
}
