import { DESTINATION_STATES, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { RequestContext } from '../../../base/http/request.ts';
import { iso, plainLocal } from '../../../base/http/time.ts';
import { coverUse } from '../../../base/providers/channel-rules.ts';
import { signedDoc } from '../../../records/frozen-content/snapshot.ts';
import type { AssetPreviews } from '../../media/preview.ts';
import { loadOpenRequests, type OpenRequest, ReviewRequestSchema } from './content-approval.ts';
import {
  loadItemMedia,
  type ReviewMedia,
  ReviewMediaSchema,
  type StoredMedia,
  shownOn,
} from './content-media.ts';
import type { ReviewerDecideDeps } from './decide.ts';
import { actingReviewer } from './session.ts';

const ReviewItemSchema = z.object({
  role: z.enum(['main', 'thread', 'comment']),
  doc: z.record(z.string(), z.unknown()),
  media: z.array(ReviewMediaSchema),
  delayMinutes: z.number().int().positive().nullable(),
});

const ReviewDestinationSchema = z.object({
  id: z.string(),
  channelName: z.string(),
  network: z.string(),
  publishType: z.string(),
  state: z.enum(DESTINATION_STATES),
  scheduledAt: z.iso.datetime().nullable(),
  remoteUrl: z
    .string()
    .nullable()
    .describe(
      'The published post on its network, in place of a video whose file was deleted after publishing; null otherwise.',
    ),
  items: z.array(ReviewItemSchema),
});

export const ReviewPostSchema = z.object({
  id: z.string(),
  scheduleLocal: z.iso
    .datetime({ local: true })
    .nullable()
    .describe(
      'While an approval request is open, the time that request binds; null when it binds none.',
    ),
  scheduleTz: z.string().nullable(),
  destinations: z.array(ReviewDestinationSchema),
  approval: ReviewRequestSchema.nullable(),
});

export type ReviewPostDto = z.output<typeof ReviewPostSchema>;

interface LooseItem {
  readonly role: string;
  readonly doc: unknown;
  readonly media: readonly ReviewMedia[];
  readonly delayMinutes: number | null;
}

export interface ReviewContentDeps extends ReviewerDecideDeps {
  readonly previews: AssetPreviews;
}

function loadPosts(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  return trx
    .selectFrom('posts')
    .select(['id', 'schedule_local', 'schedule_tz'])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', postIds)
    .where('deleted_at', 'is', null)
    .orderBy('schedule_local', (ob) => ob.asc().nullsLast())
    .orderBy('id')
    .execute();
}

function loadDestinations(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  return trx
    .selectFrom('post_destinations as d')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .leftJoin('post_variants as v', (join) =>
      join.onRef('v.workspace_id', '=', 'd.workspace_id').onRef('v.id', '=', 'd.variant_id'),
    )
    .select(['d.id', 'd.post_id', 'd.variant_id', 'v.is_default', 'a.display_name'])
    .select(['d.provider', 'd.publish_type', 'd.state', 'd.scheduled_at'])
    .select(['d.frozen_signature', 'd.delivery_mode', 'd.remote_url', 'a.capabilities'])
    .where('d.workspace_id', '=', workspaceId)
    .where('d.post_id', 'in', postIds)
    .orderBy('a.created_at')
    .orderBy('a.id')
    .orderBy('d.publish_type')
    .execute();
}

function loadItems(trx: TenantDb, workspaceId: string, postIds: readonly string[]) {
  return trx
    .selectFrom('variant_items as i')
    .innerJoin('post_variants as v', (join) =>
      join.onRef('v.workspace_id', '=', 'i.workspace_id').onRef('v.id', '=', 'i.variant_id'),
    )
    .select(['i.id', 'i.post_id', 'i.variant_id', 'v.is_default', 'i.role', 'i.doc'])
    .select(['i.doc_schema_v', 'i.delay_minutes'])
    .where('i.workspace_id', '=', workspaceId)
    .where('i.post_id', 'in', postIds)
    .orderBy('i.position')
    .execute();
}

type ItemRow = Awaited<ReturnType<typeof loadItems>>[number];
type DestinationRow = Awaited<ReturnType<typeof loadDestinations>>[number];

function signatureOf(destination: DestinationRow, request: OpenRequest | undefined): unknown {
  return request?.signatures.has(destination.id) === true
    ? request.signatures.get(destination.id)
    : destination.frozen_signature;
}

interface Shown {
  readonly items: readonly ItemRow[];
  readonly media: ReadonlyMap<string, readonly StoredMedia[]>;
  readonly signature: unknown;
  readonly cover: ReturnType<typeof coverUse>;
}

// An approval binds the text with the channel's signature, so the reviewer reads it with the signature too.
function itemsFor(destination: DestinationRow, shown: Shown): LooseItem[] {
  const { items, media, signature, cover } = shown;
  const own = destination.is_default === false ? destination.variant_id : null;
  return items
    .filter((item) =>
      own === null
        ? item.post_id === destination.post_id && item.is_default
        : item.variant_id === own,
    )
    .map((item) => ({
      role: item.role,
      doc:
        item.role === 'main' && signature !== null
          ? signedDoc(item.doc, item.doc_schema_v, signature)
          : item.doc,
      media: shownOn(media.get(item.id) ?? [], cover),
      delayMinutes: item.delay_minutes,
    }));
}

function linkForCleared(destination: DestinationRow, items: readonly LooseItem[]): string | null {
  const cleared = items.some(({ media }) => media.some(({ original }) => original === 'cleared'));
  return cleared ? destination.remote_url : null;
}

// Media URLs are signed only here, after the cookie lookup found the link live, and die within minutes, so a revoked link stops showing media soon after.
export async function reviewPosts(
  trx: TenantDb,
  ctx: RequestContext,
  deps: ReviewContentDeps,
): Promise<ReviewPostDto[]> {
  const reviewer = actingReviewer(ctx);
  const { workspaceId, postIds } = reviewer;
  if (postIds.length === 0) return [];
  const posts = await loadPosts(trx, workspaceId, postIds);
  const ids = posts.map((post) => post.id);
  if (ids.length === 0) return [];
  for (const postId of ids) ctx.authorize('posts:read', { workspaceId, postId });
  // Requests come first: an edit after this read closes the request, so a decision on newer text is refused.
  const requests = await loadOpenRequests(trx, ctx, deps, ids);
  const destinations = await loadDestinations(trx, workspaceId, ids);
  const items = await loadItems(trx, workspaceId, ids);
  const media = await loadItemMedia(trx, deps.previews, workspaceId, items);
  return posts.map((post) => {
    const request = requests.get(post.id);
    const slot = request?.slot ?? { local: plainLocal(post.schedule_local), tz: post.schedule_tz };
    return ReviewPostSchema.parse({
      id: encodePublicId('post', post.id),
      scheduleLocal: slot.local,
      scheduleTz: slot.tz,
      destinations: destinations
        .filter((d) => d.post_id === post.id)
        .map((d) => {
          const own = itemsFor(d, {
            items,
            media,
            signature: signatureOf(d, request),
            cover: coverUse(deps.providers.get(d.provider), {
              publishType: d.publish_type,
              deliveryMode: d.delivery_mode,
              capabilities: d.capabilities,
            }),
          });
          return {
            id: encodePublicId('destination', d.id),
            channelName: d.display_name,
            network: d.provider,
            publishType: d.publish_type,
            state: d.state,
            scheduledAt: iso(d.scheduled_at),
            remoteUrl: linkForCleared(d, own),
            items: own,
          };
        }),
      approval: request?.shown ?? null,
    });
  });
}
