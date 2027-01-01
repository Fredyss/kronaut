import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { iso } from '../../base/http/time.ts';
import { clearsOn } from '../../records/original-availability/clearing-settings.ts';
import {
  OriginalSchema,
  SHOWN_COLUMNS,
  type ShownRow,
  shownOriginal,
} from '../../records/original-availability/original.ts';

const REJECTED_REASONS = [
  'video_stream_missing',
  'video_too_short',
  'video_too_long',
  'video_unreadable',
  'video_too_large',
  'video_duplicate',
] as const;

export const ALT_TEXT_MAX = 1500;

const MEDIA_ID = /^media_[0-9a-hjkmnp-tv-z]{26}$/;

export const MediaAssetSchema = z.object({
  id: z.string().regex(MEDIA_ID),
  kind: z.enum(['image', 'video']),
  mime: z.string().nullable(),
  bytes: z.number().int().nonnegative().nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
  frameRate: z.number().positive().nullable(),
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .nullable(),
  state: z.enum(['uploading', 'quarantined', 'processing', 'ready', 'rejected']),
  aiGenerated: z.boolean(),
  altText: z
    .string()
    .refine((text) => [...text].length <= ALT_TEXT_MAX)
    .nullable(),
  createdAt: z.iso.datetime(),
  rejectedReason: z.enum(REJECTED_REASONS).nullable(),
  duplicateOf: z.string().regex(MEDIA_ID).nullable(),
  original: OriginalSchema,
  kept: z.boolean().describe('The file of a kept video is never deleted after publishing.'),
  clearsOn: z.iso
    .datetime()
    .nullable()
    .describe(
      'When the file of this video is deleted at the earliest, because nothing needs it any more. Null while it is needed or kept, up to an hour after that, in a workspace that deletes none, and after a restore until someone confirms it.',
    ),
  clearingPaused: z
    .boolean()
    .describe(
      'Publishing is paused on the whole server. Until it goes on, no file is deleted, whatever clearsOn says.',
    ),
});

export type MediaAssetDto = z.output<typeof MediaAssetSchema>;

export const MEDIA_ASSET_COLUMNS = [
  'id',
  'kind',
  'mime',
  'bytes',
  'width',
  'height',
  'duration_ms',
  'frame_rate_milli',
  'sha256',
  ...SHOWN_COLUMNS,
  'ai_generated',
  'alt_text',
  'created_at',
  'rejected_reason',
  'duplicate_of_id',
  'kept_at',
  clearsOn(sql`free_since`).as('clears_on'),
  sql<boolean>`(select instance_paused()) is distinct from false`.as('clearing_paused'),
] as const;

export interface MediaAssetRow extends ShownRow {
  readonly id: string;
  readonly kind: string;
  readonly mime: string | null;
  readonly bytes: string | null;
  readonly width: number | null;
  readonly height: number | null;
  readonly duration_ms: number | null;
  readonly frame_rate_milli: number | null;
  readonly sha256: Buffer | null;
  readonly state: string;
  readonly ai_generated: boolean;
  readonly alt_text: string | null;
  readonly created_at: Date;
  readonly rejected_reason: string | null;
  readonly duplicate_of_id: string | null;
  readonly kept_at: Date | null;
  readonly clears_on: Date | null;
  readonly clearing_paused: boolean;
}

export function toMediaAssetDto(row: MediaAssetRow): MediaAssetDto {
  return MediaAssetSchema.parse({
    id: encodePublicId('media', row.id),
    kind: row.kind,
    mime: row.mime,
    bytes: row.bytes === null ? null : Number(row.bytes),
    width: row.width,
    height: row.height,
    durationMs: row.duration_ms,
    frameRate: row.frame_rate_milli === null ? null : row.frame_rate_milli / 1000,
    sha256: row.sha256 === null ? null : row.sha256.toString('hex'),
    state: row.state,
    aiGenerated: row.ai_generated,
    altText: row.alt_text,
    createdAt: row.created_at.toISOString(),
    rejectedReason: row.rejected_reason,
    duplicateOf: row.duplicate_of_id === null ? null : encodePublicId('media', row.duplicate_of_id),
    original: shownOriginal(row),
    kept: row.kept_at !== null,
    clearsOn: iso(row.clears_on),
    clearingPaused: row.clearing_paused,
  });
}

export async function findMediaAsset(
  trx: TenantDb,
  workspaceId: string,
  mediaId: string,
): Promise<MediaAssetDto | null> {
  const row = await trx
    .selectFrom('media_assets')
    .select(MEDIA_ASSET_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', mediaId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
  return row === undefined ? null : toMediaAssetDto(row);
}
