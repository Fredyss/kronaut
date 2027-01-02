import type {
  ItemRole,
  MediaLimits,
  PostTypeSpec,
  ProviderManifest,
  TextCounting,
} from '@kronaut/core';
import { checkText, type TextRules } from './text.ts';
import { validateItemMedia } from './validate-media.ts';

export interface DraftMedia {
  readonly id?: string;
  readonly kind: 'image' | 'video';
  readonly mime: string;
  readonly bytes: number;
  readonly width?: number;
  readonly height?: number;
  readonly durationMs?: number;
  readonly altText?: string;
  readonly cover?: { readonly mime: string; readonly bytes: number };
}

export interface DraftItem {
  readonly role: ItemRole;
  readonly text: string;
  readonly media: readonly DraftMedia[];
}

export type IssueCode =
  | 'unknown_post_type'
  | 'post_type_unavailable'
  | 'no_items'
  | 'invalid_item_roles'
  | 'item_empty'
  | 'text_too_long'
  | 'too_many_links'
  | 'too_many_hashtags'
  | 'too_many_mentions'
  | 'too_few_media'
  | 'too_many_media'
  | 'too_many_videos'
  | 'media_repeated'
  | 'media_total_too_large'
  | 'media_not_allowed'
  | 'media_kind_unsupported'
  | 'mixed_media_unsupported'
  | 'mime_unsupported'
  | 'file_too_large'
  | 'media_metadata_missing'
  | 'image_too_narrow'
  | 'image_too_wide'
  | 'image_sides_too_long'
  | 'aspect_out_of_range'
  | 'duration_too_short'
  | 'duration_too_long'
  | 'frame_rate_too_high'
  | 'resolution_too_high'
  | 'resolution_too_low'
  | 'alt_text_required'
  | 'alt_text_too_long'
  | 'cover_type_unsupported'
  | 'cover_too_large'
  | 'forbidden_characters'
  | 'setting_required'
  | 'delay_needs_automatic';

export interface ValidationIssue {
  readonly code: IssueCode;
  readonly itemIndex?: number;
  readonly mediaIndex?: number;
  readonly counting?: TextCounting;
  readonly limit?: number;
  readonly actual?: number;
  readonly field?: string;
}

export function accountPostType(
  manifest: ProviderManifest,
  postTypeId: string,
  capabilities?: unknown,
): PostTypeSpec | undefined {
  const postType = manifest.postTypes.find((candidate) => candidate.id === postTypeId);
  if (postType === undefined || manifest.accountPostType === undefined) return postType;
  return manifest.accountPostType(postType, capabilities);
}

export const MAX_ITEMS = 25;

export function itemRolesValid(roles: readonly ItemRole[]): boolean {
  if (roles.length === 0 || roles[0] !== 'main') return false;
  const rest = roles.slice(1);
  const comment = rest.indexOf('comment');
  if (comment !== -1 && comment !== rest.length - 1) return false;
  return rest.every((role, index) => role === 'thread' || index === comment);
}

export function validate(
  manifest: ProviderManifest,
  postTypeId: string,
  items: readonly DraftItem[],
  capabilities?: unknown,
): ValidationIssue[] {
  const postType = accountPostType(manifest, postTypeId, capabilities);
  if (postType === undefined) {
    return [{ code: 'unknown_post_type' }];
  }
  if (postType.delivery === 'unsupported') {
    return [{ code: 'post_type_unavailable' }];
  }
  if (items.length === 0) {
    return [{ code: 'no_items' }];
  }
  if (!itemRolesValid(items.map((item) => item.role))) {
    return [{ code: 'invalid_item_roles' }];
  }
  const sent = sentItems(postType, items);
  const issues: ValidationIssue[] = [];
  for (const { item, itemIndex, rules } of sent) {
    if (isEmpty(item, rules.media)) issues.push({ code: 'item_empty', itemIndex });
    for (const issue of checkText(rules.text, [item])) issues.push({ ...issue, itemIndex });
  }
  for (const { item, itemIndex } of sent) {
    if (item.role === 'main' && hasForbiddenChars(item.text, postType.forbiddenChars))
      issues.push({ code: 'forbidden_characters', itemIndex });
  }
  for (const { item, itemIndex, rules } of sent) {
    validateItemMedia(item, itemIndex, rules.media, issues);
  }
  return issues;
}

export function takesMedia(
  manifest: ProviderManifest,
  postTypeId: string,
  media: readonly DraftMedia[],
  capabilities?: unknown,
): boolean {
  const postType = accountPostType(manifest, postTypeId, capabilities);
  if (postType === undefined || postType.delivery === 'unsupported') return false;
  const issues: ValidationIssue[] = [];
  validateItemMedia({ role: 'main', text: '', media }, 0, postType.media, issues);
  return issues.length === 0;
}

// Where media is a must, its absence is already an issue of its own.
function isEmpty({ role, text, media }: DraftItem, { minCount }: MediaLimits): boolean {
  if (text.trim() !== '' || media.length > 0) return false;
  return role === 'comment' || minCount === 0;
}

function hasForbiddenChars(text: string, forbidden: string | undefined): boolean {
  if (forbidden === undefined) return false;
  for (const char of forbidden) if (text.includes(char)) return true;
  return false;
}

interface SentItem {
  readonly item: DraftItem;
  readonly itemIndex: number;
  readonly rules: { readonly text: TextRules; readonly media: MediaLimits };
}

function sentItems(postType: PostTypeSpec, items: readonly DraftItem[]): SentItem[] {
  const { thread, comment } = postType;
  let threads = 0;
  return items.flatMap((item, itemIndex) => {
    if (item.role === 'main')
      return [{ item, itemIndex, rules: { text: postType, media: postType.media } }];
    if (item.role === 'comment') {
      return comment === undefined
        ? []
        : [{ item, itemIndex, rules: { text: { text: comment.text }, media: postType.media } }];
    }
    threads += 1;
    return thread === undefined || threads > thread.maxItems
      ? []
      : [{ item, itemIndex, rules: { text: postType, media: thread.media } }];
  });
}
