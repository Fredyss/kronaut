import { type KnownReferences, storedDoc, toPlainText, visibleText } from '@kronaut/compose';
import { type AccessScope, decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { loadSignatures } from '../../../access/channels/signature-read.ts';
import { providerRules } from '../../../base/providers/channel-rules.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import type { Material, Sent } from '../data-list.ts';
import type { Prompt } from '../model/model.ts';
import {
  type Brief,
  namedChannels,
  namedImages,
  type Question,
  type Rewrite,
} from '../question.ts';
import { type Channel, refused, requireChannels } from './channels.ts';
import { freeTimes } from './free-times.ts';
import { fits, promptFor } from './prompt.ts';
import { recentPosts } from './recent-posts.ts';

export interface Asking {
  readonly workspaceId: string;
  readonly scope: AccessScope | null;
  readonly now: Temporal.Instant;
  readonly providers: ProviderRegistry;
}

// What the numbers in the prompt stand for: number 1 is the first entry.
export interface Offered {
  readonly posts: number;
  readonly channelIds: readonly string[];
  readonly mediaIds: readonly string[];
  readonly times: readonly Temporal.Instant[];
}

export interface Context {
  readonly prompt: Prompt;
  readonly images: readonly string[];
  readonly offered: Offered;
  readonly known: KnownReferences;
  readonly brandId: string | null;
}

function shownOrNull(text: string | null): string | null {
  return text === null ? null : visibleText(text);
}

async function readBrand(trx: TenantDb, workspaceId: string, brandId: string | null) {
  if (brandId === null) return undefined;
  const row = await trx
    .selectFrom('brands')
    .select(['name', 'default_language', 'website_url', 'approved_domains'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', brandId)
    .executeTakeFirstOrThrow();
  return {
    name: visibleText(row.name),
    language: shownOrNull(row.default_language),
    website: shownOrNull(row.website_url),
    approved_domains: row.approved_domains.map(visibleText),
  };
}

type Brand = NonNullable<Awaited<ReturnType<typeof readBrand>>>;

async function describe(trx: TenantDb, asking: Asking, channels: readonly Channel[]) {
  const { workspaceId, providers } = asking;
  const signatures = await loadSignatures(
    trx,
    workspaceId,
    channels.flatMap(({ saved_text_id }) => saved_text_id ?? []),
  );
  return channels.map((channel, index) => {
    const signature = signatures.get(channel.saved_text_id ?? '');
    const rules = providerRules(providers.get(channel.provider), channel.capabilities);
    return {
      number: index + 1,
      name: visibleText(channel.display_name),
      network: channel.provider,
      text_limits: rules.postTypes.map(({ id, text }) => ({
        post_type: id,
        limits: text.map(({ counting, max }) => ({ counting, max })),
      })),
      signature:
        signature === undefined ? null : visibleText(toPlainText(storedDoc(signature.doc))),
    };
  });
}

async function requireImages(trx: TenantDb, workspaceId: string, question: Question) {
  const named = namedImages(question);
  if (named.length === 0) return [];
  const ids = named.map(({ publicId }) => decodePublicId('media', publicId));
  const ready = await trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where((eb) => eb('id', '=', eb.fn.any(eb.val(ids.filter((id) => id !== null)))))
    .where('kind', '=', 'image')
    .where('state', '=', 'ready')
    .where('deleted_at', 'is', null)
    .where('original_purged_at', 'is', null)
    .execute();
  return named.map(({ path }, index) => {
    const found = ready.find(({ id }) => id === ids[index]);
    if (found === undefined) throw refused(path, 'not_found');
    return found.id;
  });
}

function fitted(kind: Question['kind'], sent: Sent): Prompt {
  const recent = sent.material.recent_posts ?? [];
  for (let kept = recent.length; kept >= 0; kept -= 1) {
    const material: Material =
      kept === recent.length
        ? sent.material
        : { ...sent.material, recent_posts: recent.slice(0, kept) };
    const prompt = promptFor(kind, { ...sent, material });
    if (fits(prompt)) return prompt;
  }
  throw refused(kind === 'brief' ? 'body.brief' : 'body.text', 'too_long');
}

function knownFrom(text: string, brand: Brand | undefined): KnownReferences {
  return {
    texts: [text],
    domains: brand?.approved_domains ?? [],
    website: brand?.website ?? null,
  };
}

async function gatherBrief(trx: TenantDb, asking: Asking, question: Brief): Promise<Context> {
  const { workspaceId, scope, now } = asking;
  const channels = await requireChannels(trx, workspaceId, namedChannels(question));
  const brandId = channels[0]?.brand_id ?? null;
  if (channels.some(({ brand_id }) => brand_id !== brandId)) {
    throw refused('body.channelIds', 'brands_mixed');
  }
  const images = await requireImages(trx, workspaceId, question);
  const channelIds = channels.map(({ id }) => id);
  const times = await freeTimes(trx, { workspaceId, channelIds, now });
  const brand = await readBrand(trx, workspaceId, brandId);
  const brief = visibleText(question.brief);
  const material: Material = {
    ...(brand === undefined ? {} : { brand }),
    channels: await describe(trx, asking, channels),
    free_times: times.map(({ shown, channels: on }, index) => ({
      number: index + 1,
      at: shown,
      channels: on,
    })),
    recent_posts: await recentPosts(trx, { workspaceId, brandId, channelIds, scope, now }),
    images: images.map((_, index) => ({ number: index + 1 })),
  };
  return {
    prompt: fitted('brief', { request: { brief, posts: question.posts }, material }),
    images,
    offered: {
      posts: question.posts,
      channelIds: question.channelIds,
      mediaIds: question.mediaIds,
      times: times.map(({ at }) => at),
    },
    known: knownFrom(brief, brand),
    brandId,
  };
}

async function gatherRewrite(trx: TenantDb, asking: Asking, question: Rewrite): Promise<Context> {
  const { workspaceId } = asking;
  const [target, ...writtenFor] = await requireChannels(trx, workspaceId, namedChannels(question));
  if (target === undefined) throw new Error('a rewrite names its channel');
  if (writtenFor.some(({ brand_id }) => brand_id !== target.brand_id)) {
    throw refused('body.writtenForChannelIds', 'other_brand');
  }
  const brand = await readBrand(trx, workspaceId, target.brand_id);
  const text = visibleText(question.text);
  const material: Material = {
    rewrite_text: text,
    ...(brand === undefined ? {} : { brand }),
    channels: await describe(trx, asking, [target]),
  };
  return {
    prompt: fitted('rewrite', { request: { channel: 1 }, material }),
    images: [],
    offered: { posts: 1, channelIds: [question.channelId], mediaIds: [], times: [] },
    known: knownFrom(text, brand),
    brandId: target.brand_id,
  };
}

export function gather(trx: TenantDb, asking: Asking, question: Question): Promise<Context> {
  return question.kind === 'brief'
    ? gatherBrief(trx, asking, question)
    : gatherRewrite(trx, asking, question);
}
