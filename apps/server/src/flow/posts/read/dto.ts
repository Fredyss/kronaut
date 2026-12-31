import { DESTINATION_STATES, encodePublicId, type Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { hidesGroups } from '../../../base/http/grant-scopes.ts';
import { iso, plainLocal } from '../../../base/http/time.ts';
import { OriginalSchema } from '../../../records/original-availability/original.ts';
import { loadPostTags, PostTagSchema, tagFields } from '../../../steps/tags/read.ts';
import { loadApproval, PostApprovalSchema } from './approval-read.ts';
import { PostAskSchema } from './asked.ts';
import { CoverResultSchema } from './cover-result.ts';
import { loadDestinations } from './destinations-read.ts';

const JsonObject = z.record(z.string(), z.unknown());
const Instant = z.iso.datetime();

const PostMediaSchema = z.object({
  mediaId: z.string(),
  position: z.number().int().nonnegative(),
  altText: z.string().nullable(),
  cover: z
    .object({
      mediaId: z.string(),
      atMs: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .describe(
          'The moment of the video that the picture was taken from; null for another image.',
        ),
    })
    .nullable()
    .describe('The picture people see before they play this video, on networks that take one.'),
});

const PostItemSchema = z.object({
  position: z.number().int().nonnegative(),
  role: z.enum(['main', 'thread', 'comment']),
  doc: JsonObject,
  media: z.array(PostMediaSchema),
  delayMinutes: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe('Minutes this part waits after the part before it is live; null sends it at once.'),
});

const PostDestinationSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  provider: z.string(),
  publishType: z.string(),
  deliveryMode: z.enum(['auto', 'reminder']),
  settings: JsonObject,
  state: z.enum(DESTINATION_STATES),
  stateReason: z.string().nullable(),
  version: z.number().int().positive(),
  scheduledAt: Instant.nullable(),
  remoteUrl: z.string().nullable(),
  publishedAt: Instant.nullable(),
  nextPartAt: Instant.nullable().describe(
    'When the next open part of a live destination is due; null when no part is waiting to be sent.',
  ),
  coverResult: CoverResultSchema,
  frozenAt: Instant.nullable().describe(
    'When the last schedule call froze this destination for publishing; null while it is a draft.',
  ),
  lastErrorCode: z.string().nullable(),
  variant: z.number().int().nonnegative().nullable(),
  skipSignature: z.boolean(),
  sourceGroupId: z.string().nullable(),
  signature: JsonObject.nullable(),
  signatureHeld: z.boolean(),
  standingApprovalId: z.string().nullable(),
});

const PostVariantSchema = z.object({ items: z.array(PostItemSchema) });

export const PostSchema = z.object({
  id: z.string(),
  version: z.number().int().positive(),
  title: z.string().nullable(),
  scheduleMode: z.enum(['unscheduled', 'asap', 'instant', 'local_per_destination']),
  scheduleLocal: z.iso.datetime({ local: true }).nullable(),
  scheduleTz: z.string().nullable(),
  seriesId: z.string().nullable(),
  evergreen: z.enum(['active', 'removed']).nullable(),
  tags: z.array(PostTagSchema),
  publishSummary: z.enum([
    'draft',
    'in_review',
    'scheduled',
    'in_progress',
    'needs_action',
    'completed_all',
    'completed_partial',
    'completed_failed',
    'canceled',
  ]),
  approval: PostApprovalSchema,
  items: z.array(PostItemSchema),
  variants: z.array(PostVariantSchema),
  destinations: z.array(PostDestinationSchema),
  createdAt: Instant,
  updatedAt: Instant,
});

export type PostDto = z.output<typeof PostSchema>;

export const ThumbnailSchema = z.object({
  kind: z.enum(['image', 'video']),
  url: z.url(),
  durationMs: z.number().int().nonnegative().nullable(),
  original: OriginalSchema,
});

export const PostSummarySchema = PostSchema.pick({
  id: true,
  version: true,
  title: true,
  publishSummary: true,
  scheduleMode: true,
  scheduleLocal: true,
  scheduleTz: true,
  tags: true,
  updatedAt: true,
}).extend({
  excerpt: z.string(),
  mediaCount: z.number().int().nonnegative(),
  thumbnail: ThumbnailSchema.nullable(),
  approvalRequest: PostAskSchema,
  destinations: z.array(
    PostDestinationSchema.pick({
      id: true,
      accountId: true,
      provider: true,
      publishType: true,
      state: true,
      scheduledAt: true,
      publishedAt: true,
      nextPartAt: true,
      coverResult: true,
      remoteUrl: true,
      lastErrorCode: true,
      standingApprovalId: true,
    }).extend({
      customized: z
        .boolean()
        .describe('True when this destination has its own version instead of the shared content.'),
    }),
  ),
});

export type PostSummaryDto = z.output<typeof PostSummarySchema>;

async function loadPost(trx: TenantDb, workspaceId: string, postId: string) {
  return await trx
    .selectFrom('posts')
    .select([
      'id',
      'version',
      'title',
      'schedule_mode',
      'schedule_local',
      'schedule_tz',
      'series_id',
      'publish_summary',
      'created_at',
      'updated_at',
    ])
    .select((eb) =>
      eb
        .selectFrom('evergreen_posts as e')
        .select('e.state')
        .whereRef('e.workspace_id', '=', 'posts.workspace_id')
        .whereRef('e.post_id', '=', 'posts.id')
        .as('evergreen'),
    )
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .where('deleted_at', 'is', null)
    .executeTakeFirst();
}

async function loadItems(trx: TenantDb, workspaceId: string, postId: string) {
  const items = await trx
    .selectFrom('variant_items as i')
    .innerJoin('post_variants as v', (join) =>
      join.onRef('v.workspace_id', '=', 'i.workspace_id').onRef('v.id', '=', 'i.variant_id'),
    )
    .select(['i.id', 'i.variant_id', 'v.is_default', 'i.position', 'i.role', 'i.doc'])
    .select('i.delay_minutes')
    .where('i.workspace_id', '=', workspaceId)
    .where('i.post_id', '=', postId)
    .orderBy('i.position')
    .execute();
  const media =
    items.length === 0
      ? []
      : await trx
          .selectFrom('item_media as m')
          .leftJoin('media_stills as s', (join) =>
            join
              .onRef('s.workspace_id', '=', 'm.workspace_id')
              .onRef('s.image_id', '=', 'm.cover_asset_id')
              .onRef('s.video_id', '=', 'm.media_asset_id'),
          )
          .select(['m.item_id', 'm.media_asset_id', 'm.position', 'm.alt_text'])
          .select(['m.cover_asset_id', 's.at_ms'])
          .where('m.workspace_id', '=', workspaceId)
          .where(
            'm.item_id',
            'in',
            items.map((item) => item.id),
          )
          .orderBy('m.position')
          .execute();
  return items.map((item) => ({
    variantId: item.variant_id,
    isDefault: item.is_default,
    position: item.position,
    role: item.role,
    doc: item.doc,
    media: media
      .filter((m) => m.item_id === item.id)
      .map((m) => ({
        mediaId: encodePublicId('media', m.media_asset_id),
        position: m.position,
        altText: m.alt_text,
        cover:
          m.cover_asset_id === null
            ? null
            : { mediaId: encodePublicId('media', m.cover_asset_id), atMs: m.at_ms },
      })),
    delayMinutes: item.delay_minutes,
  }));
}

type LoadedItem = Awaited<ReturnType<typeof loadItems>>[number];
type LoadedDestination = Awaited<ReturnType<typeof loadDestinations>>[number];

function itemOf({ position, role, doc, media, delayMinutes }: LoadedItem) {
  return { position, role, doc, media, delayMinutes };
}

function indexVariants(items: readonly LoadedItem[], loaded: readonly LoadedDestination[]) {
  const order: string[] = [];
  const destinations = loaded.map(({ variantId, ...d }) => {
    if (variantId === null) return { ...d, variant: null };
    if (!order.includes(variantId)) order.push(variantId);
    return { ...d, variant: order.indexOf(variantId) };
  });
  const variants = order.map((id) => ({
    items: items.filter((item) => item.variantId === id).map(itemOf),
  }));
  return { variants, destinations };
}

async function findPost(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
  viewer: Principal | null,
): Promise<PostDto | null> {
  const post = await loadPost(trx, workspaceId, postId);
  if (post === undefined) return null;

  const loaded = await loadItems(trx, workspaceId, postId);
  const { variants, destinations } = indexVariants(
    loaded,
    await loadDestinations(trx, workspaceId, postId, hidesGroups(viewer)),
  );
  const items = loaded.filter((item) => item.isDefault).map(itemOf);
  const tags = (await loadPostTags(trx, workspaceId, [postId])).get(postId) ?? [];

  return PostSchema.parse({
    id: encodePublicId('post', post.id),
    version: post.version,
    title: post.title,
    scheduleMode: post.schedule_mode,
    scheduleLocal: plainLocal(post.schedule_local),
    scheduleTz: post.schedule_tz,
    seriesId: post.series_id === null ? null : encodePublicId('series', post.series_id),
    evergreen: post.evergreen,
    tags: tags.map(tagFields),
    publishSummary: post.publish_summary,
    approval: await loadApproval(trx, workspaceId, postId),
    items,
    variants,
    destinations,
    createdAt: iso(post.created_at),
    updatedAt: iso(post.updated_at),
  });
}

export async function readPost(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
  viewer: Principal | null,
): Promise<PostDto> {
  const post = await findPost(trx, workspaceId, postId, viewer);
  if (post === null) throw new Error(`post ${postId} vanished inside its own transaction`);
  return post;
}
