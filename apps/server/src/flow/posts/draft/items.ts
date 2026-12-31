import {
  canonicalizeDoc,
  DOC_SCHEMA_V,
  DocError,
  type DocJson,
  itemRolesValid,
  MAX_ITEMS,
} from '@kronaut/compose';
import { decodePublicId, type ItemRole } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import type { PostRef } from '../../../access/post-access/locks.ts';
import type { OriginalState } from '../../../records/original-availability/original.ts';
import type { Resolving, ResolvingItems } from '../deps.ts';
import { CoverInput, resolveCover } from './cover.ts';

const DOC_MAX_BYTES = 65536;
const DELAY_MAX_MINUTES = 1440;

const ItemInput = z.object({
  role: z.enum(['main', 'thread', 'comment']).optional(),
  doc: z.record(z.string(), z.unknown()),
  media: z
    .array(
      z.object({
        mediaId: z.string(),
        altText: z.string().max(1500).nullable().optional(),
        cover: CoverInput,
      }),
    )
    .max(35)
    .optional(),
  delayMinutes: z
    .number()
    .int()
    .min(1)
    .max(DELAY_MAX_MINUTES)
    .nullable()
    .optional()
    .describe(
      'Minutes a reply or first comment waits after the part before it is live; not on the main post, at most 1440 in all.',
    ),
});

export const ItemsInput = z.array(ItemInput).min(1).max(MAX_ITEMS);

type ItemBody = z.output<typeof ItemInput>;
type ItemsBody = z.output<typeof ItemsInput>;

interface ResolvedMedia {
  readonly assetId: string;
  readonly altText: string | null;
  readonly coverId: string | null;
}

export function mediaIn(items: ItemsBody): string[] {
  return items
    .flatMap((item) => item.media ?? [])
    .flatMap(({ mediaId, cover }) =>
      cover != null && 'mediaId' in cover ? [mediaId, cover.mediaId] : [mediaId],
    )
    .flatMap((mediaId) => decodePublicId('media', mediaId) ?? []);
}

export interface ResolvedItem {
  readonly role: ItemRole;
  readonly doc: DocJson;
  readonly media: readonly ResolvedMedia[];
  readonly delayMinutes: number | null;
}

export interface VariantRef extends PostRef {
  readonly variantId: string;
}

async function jsonbBytes(trx: TenantDb, value: unknown): Promise<number> {
  const result = await sql<{ n: number }>`
    select octet_length(cast(${JSON.stringify(value)} as jsonb)::text) as n
  `.execute(trx);
  return result.rows[0]?.n ?? 0;
}

async function resolveDoc(
  { trx, details }: Resolving,
  item: ItemBody,
  path: string,
): Promise<DocJson | null> {
  let doc: DocJson | null = null;
  try {
    doc = canonicalizeDoc(item.doc);
  } catch (err) {
    if (!(err instanceof DocError)) throw err;
    details.push({ path: `${path}.doc`, code: err.code });
  }
  if (doc !== null && (await jsonbBytes(trx, doc)) > DOC_MAX_BYTES) {
    details.push({ path: `${path}.doc`, code: 'too_large' });
  }
  return doc;
}

// A post keeps a cleared video it has, so its text can still be saved, but no post gets a new one.
function mediaIssue(original: OriginalState | null | undefined, has: boolean): string | null {
  if (original === undefined) return 'not_found';
  if (original === null) return 'not_ready';
  return original === 'cleared' && !has ? 'media_cleared' : null;
}

async function resolveMedia(
  resolving: ResolvingItems,
  item: ItemBody,
  path: string,
): Promise<ResolvedItem['media']> {
  const { details, had, originals } = resolving;
  const media: ResolvedMedia[] = [];
  for (const [index, ref] of (item.media ?? []).entries()) {
    const id = decodePublicId('media', ref.mediaId);
    const at = `${path}.media.${index}`;
    const original = id === null ? undefined : originals.get(id);
    const code = mediaIssue(original, id !== null && had.has(id));
    if (code !== null) details.push({ path: `${at}.mediaId`, code });
    else if (id !== null) {
      const coverId = await resolveCover(resolving, ref.cover, id, `${at}.cover`);
      media.push({ assetId: id, altText: ref.altText?.normalize('NFC') ?? null, coverId });
    }
  }
  return media;
}

function roleAt(item: ItemBody, index: number): ItemRole {
  return item.role ?? (index === 0 ? 'main' : 'thread');
}

function checkRoles({ details }: Resolving, items: ItemsBody, path: string): void {
  const roles = items.map(roleAt);
  if (!itemRolesValid(roles)) details.push({ path, code: 'invalid_item_roles' });
  roles.forEach((role, index) => {
    if (role === 'comment' && (items[index]?.media?.length ?? 0) > 0) {
      details.push({ path: `${path}.${index}.media`, code: 'media_not_allowed' });
    }
    if (role === 'main') return;
    items[index]?.media?.forEach(({ cover }, at) => {
      if (cover == null) return;
      details.push({ path: `${path}.${index}.media.${at}.cover`, code: 'cover_not_allowed' });
    });
  });
}

function checkDelays({ details }: Resolving, items: ItemsBody, path: string): void {
  items.forEach((item, index) => {
    if (roleAt(item, index) === 'main' && item.delayMinutes != null) {
      details.push({ path: `${path}.${index}.delayMinutes`, code: 'delay_not_allowed' });
    }
  });
  const total = items.reduce((sum, item) => sum + (item.delayMinutes ?? 0), 0);
  if (total > DELAY_MAX_MINUTES) details.push({ path, code: 'delays_too_long' });
}

export async function resolveItems(
  resolving: ResolvingItems,
  items: ItemsBody,
  path: string,
): Promise<ResolvedItem[] | null> {
  checkRoles(resolving, items, path);
  checkDelays(resolving, items, path);
  const resolved: ResolvedItem[] = [];
  for (const [index, item] of items.entries()) {
    const at = `${path}.${index}`;
    const doc = await resolveDoc(resolving, item, at);
    const media = await resolveMedia(resolving, item, at);
    if (doc === null) continue;
    const delayMinutes = item.delayMinutes ?? null;
    resolved.push({ role: roleAt(item, index), doc, media, delayMinutes });
  }
  return resolved.length === items.length ? resolved : null;
}

export async function insertItems(
  trx: TenantDb,
  ref: VariantRef,
  items: readonly ResolvedItem[],
): Promise<void> {
  for (const [position, item] of items.entries()) await insertItem(trx, ref, item, position);
}

async function insertItem(
  trx: TenantDb,
  { workspaceId, postId, variantId }: VariantRef,
  item: ResolvedItem,
  position: number,
): Promise<void> {
  const { id } = await trx
    .insertInto('variant_items')
    .values({
      workspace_id: workspaceId,
      post_id: postId,
      variant_id: variantId,
      position,
      role: item.role,
      doc: JSON.stringify(item.doc),
      doc_schema_v: DOC_SCHEMA_V,
      delay_minutes: item.delayMinutes,
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  if (item.media.length === 0) return;
  await trx
    .insertInto('item_media')
    .values(
      item.media.map((m, position) => ({
        workspace_id: workspaceId,
        item_id: id,
        media_asset_id: m.assetId,
        position,
        alt_text: m.altText,
        cover_asset_id: m.coverId,
      })),
    )
    .execute();
}
