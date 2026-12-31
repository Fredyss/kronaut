import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { iso } from '../../../base/http/time.ts';
import { readSettings } from '../../../records/original-availability/clearing-settings.ts';
import {
  HELD_REASONS,
  type HeldReason,
  type StoredVideo,
  storedVideos,
} from '../../../records/original-availability/held.ts';

export const DAYS_MAX = 365;
export const HELD_MAX = 10;

const AmountSchema = z.object({
  count: z.number().int().nonnegative(),
  bytes: z.number().int().nonnegative(),
});

export const ClearingSettingsSchema = z.object({
  clearAfterDays: z.number().int().min(1).max(DAYS_MAX).nullable(),
  needsConfirmation: z.boolean(),
  publishingPaused: z.boolean(),
});

export const ClearingSchema = ClearingSettingsSchema.extend({
  stored: AmountSchema,
  clearable: AmountSchema,
  nextClearsOn: z.iso.datetime().nullable(),
  held: z.array(
    AmountSchema.extend({
      reason: z.enum(HELD_REASONS),
      videos: z.array(z.object({ mediaId: z.string(), name: z.string().nullable() })).max(HELD_MAX),
    }),
  ),
});

const amountOf = (videos: readonly StoredVideo[]) => ({
  count: videos.length,
  bytes: videos.reduce((sum, video) => sum + video.bytes, 0),
});

function heldFor(videos: readonly StoredVideo[], reason: HeldReason) {
  const held = videos.filter((video) => video.held === reason);
  const newest = held.slice(-HELD_MAX).reverse();
  return {
    reason,
    ...amountOf(held),
    videos: newest.map(({ id, name }) => ({ mediaId: encodePublicId('media', id), name })),
  };
}

function earliest(videos: readonly StoredVideo[]): Date | null {
  const dates = videos.flatMap(({ clears_on }) => (clears_on === null ? [] : [clears_on]));
  return dates.reduce<Date | null>((a, b) => (a === null || b < a ? b : a), null);
}

// The task that sets the dates and deletes the files visits no workspace then.
async function publishingPaused(trx: TenantDb): Promise<boolean> {
  const { rows } = await sql<{ paused: boolean }>`select instance_paused() as paused`.execute(trx);
  return rows[0]?.paused === true;
}

export async function clearingSettings(trx: TenantDb, workspaceId: string) {
  const settings = await readSettings(trx, workspaceId);
  return ClearingSettingsSchema.parse({
    clearAfterDays: settings?.clear_after_days ?? null,
    needsConfirmation: settings !== undefined && settings.paused_at !== null,
    publishingPaused: await publishingPaused(trx),
  });
}

// What the setting does with the videos there are now, also while it is off, so a person sees it before they turn it on.
export async function clearingOverview(trx: TenantDb, workspaceId: string) {
  const videos = await storedVideos(trx, { workspaceId });
  return ClearingSchema.parse({
    ...(await clearingSettings(trx, workspaceId)),
    stored: amountOf(videos),
    clearable: amountOf(videos.filter((video) => video.held === null)),
    nextClearsOn: iso(earliest(videos)),
    held: HELD_REASONS.map((reason) => heldFor(videos, reason)).filter(({ count }) => count > 0),
  });
}
