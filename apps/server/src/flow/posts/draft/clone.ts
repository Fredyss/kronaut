import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { copyPostTags } from '../../../steps/tags/read.ts';
import type { Owned, OwnerActing } from '../owner/owner.ts';
import { insertDraft } from './create.ts';

export interface CloneInput {
  readonly workspaceId: string;
  readonly sourceId: string;
  readonly origin: 'recurrence' | 'duplicate';
  readonly owner: Owned;
  readonly at: { readonly local: Temporal.PlainDateTime; readonly timezone: string } | null;
  readonly seriesId: string | null;
  readonly accountId?: string;
}

type Doc = Record<string, unknown>;

async function loadSource(trx: TenantDb, input: CloneInput) {
  const { workspaceId, sourceId: postId, accountId } = input;
  const post = await trx
    .selectFrom('posts')
    .select([
      'title',
      'brand_id',
      'location_id',
      'campaign_id',
      'agent_dirty',
      'other_key_edited',
      'created_by_grant_id',
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', postId)
    .executeTakeFirstOrThrow();
  const variants = await trx
    .selectFrom('post_variants')
    .select(['id', 'is_default'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('created_at')
    .orderBy('id')
    .execute();
  const items = await trx
    .selectFrom('variant_items')
    .select(['id', 'variant_id', 'role', 'doc', 'delay_minutes'])
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .orderBy('position')
    .execute();
  const media =
    items.length === 0
      ? []
      : await trx
          .selectFrom('item_media')
          .select(['item_id', 'media_asset_id', 'alt_text', 'cover_asset_id'])
          .where('workspace_id', '=', workspaceId)
          .where(
            'item_id',
            'in',
            items.map((item) => item.id),
          )
          .orderBy('position')
          .execute();
  const destinations = await trx
    .selectFrom('post_destinations')
    .select(['social_account_id', 'publish_type', 'delivery_mode', 'settings', 'variant_id'])
    .select('skip_signature')
    .where('workspace_id', '=', workspaceId)
    .where('post_id', '=', postId)
    .$if(accountId !== undefined, (qb) => qb.where('social_account_id', '=', accountId as string))
    .orderBy('created_at')
    .orderBy('id')
    .execute();
  return { post, variants, items, media, destinations };
}

type Source = Awaited<ReturnType<typeof loadSource>>;

function itemsOf(source: Source, variantId: string) {
  return source.items
    .filter((item) => item.variant_id === variantId)
    .map((item) => ({
      role: item.role as 'main' | 'thread' | 'comment',
      doc: item.doc as Doc,
      media: source.media
        .filter((m) => m.item_id === item.id)
        .map((m) => ({
          mediaId: encodePublicId('media', m.media_asset_id),
          altText: m.alt_text,
          cover:
            m.cover_asset_id === null
              ? null
              : { mediaId: encodePublicId('media', m.cover_asset_id) },
        })),
      delayMinutes: item.delay_minutes,
    }));
}

function bodyOf(source: Source) {
  const fallback = source.variants.find((v) => v.is_default)?.id ?? null;
  const custom = source.variants.filter(
    (v) => !v.is_default && source.destinations.some((d) => d.variant_id === v.id),
  );
  return {
    ...(source.post.title === null ? {} : { title: source.post.title }),
    items: fallback === null ? [] : itemsOf(source, fallback),
    variants: custom.map((v) => ({ items: itemsOf(source, v.id) })),
    destinations: source.destinations.map((d) => {
      const index = custom.findIndex((v) => v.id === d.variant_id);
      return {
        accountId: encodePublicId('socialAccount', d.social_account_id),
        publishType: d.publish_type,
        deliveryMode: d.delivery_mode as 'auto' | 'reminder',
        settings: d.settings as Doc,
        variant: index < 0 ? null : index,
        skipSignature: d.skip_signature,
      };
    }),
  };
}

function scheduleOf(at: CloneInput['at']) {
  if (at === null) return { schedule_mode: 'unscheduled' } as const;
  return {
    schedule_mode: 'instant',
    schedule_local: at.local.toString(),
    schedule_tz: at.timezone,
  } as const;
}

// A copy keeps who wrote the content, so a key can't launder another key's text by duplicating it (ADR-0084).
function otherKeyWrote(
  post: { readonly other_key_edited: boolean; readonly created_by_grant_id: string | null },
  ownerGrantId: string | null,
): boolean {
  const author = post.created_by_grant_id;
  return post.other_key_edited || (author !== null && author !== ownerGrantId);
}

export async function clonePost(
  trx: TenantDb,
  deps: { readonly providers: ProviderRegistry; readonly acting: Pick<OwnerActing, 'authorize'> },
  input: CloneInput,
): Promise<string> {
  const { workspaceId, owner } = input;
  const source = await loadSource(trx, input);
  const { post } = source;
  const copyId = await insertDraft(trx, deps.providers, {
    workspaceId,
    body: bodyOf(source),
    columns: {
      origin: input.origin,
      created_by_user_id: owner.owner_user_id,
      created_by_grant_id: owner.owner_grant_id,
      brand_id: post.brand_id,
      location_id: post.location_id,
      campaign_id: post.campaign_id,
      ...scheduleOf(input.at),
      series_id: input.seriesId,
      agent_dirty: post.agent_dirty,
      other_key_edited: otherKeyWrote(post, owner.owner_grant_id),
    },
    ignoreGroupPicks: true,
    copiedMedia: new Set(source.media.map((m) => m.media_asset_id)),
    authorize: (units) => deps.acting.authorize('posts:draft', { workspaceId, units }),
  });
  await copyPostTags(trx, workspaceId, input.sourceId, copyId);
  return copyId;
}
