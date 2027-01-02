import type { IssueCode } from '@kronaut/compose/text';
import { m } from '../../base/locale/i18n.ts';
import { isBlank } from '../../records/posts/doc.ts';
import type { Content } from './content/contents.ts';
import { delaysTooLong } from './content/items.ts';

type Texts = Readonly<Record<string, () => string>>;

const ISSUES: Texts & Readonly<Record<IssueCode, () => string>> = {
  text_too_long: () => m.issue_text_too_long(),
  too_many_links: () => m.issue_too_many_links(),
  too_many_media: () => m.issue_too_many_media(),
  too_few_media: () => m.issue_too_few_media(),
  media_not_allowed: () => m.issue_media_not_allowed(),
  mime_unsupported: () => m.issue_mime_unsupported(),
  file_too_large: () => m.issue_file_too_large(),
  aspect_out_of_range: () => m.issue_aspect_out_of_range(),
  resolution_too_high: () => m.issue_resolution_too_high(),
  frame_rate_too_high: () => m.issue_frame_rate_too_high(),
  image_too_wide: () => m.issue_image_too_wide(),
  image_too_narrow: () => m.issue_image_too_narrow(),
  alt_text_too_long: () => m.issue_alt_text_too_long(),
  alt_text_required: () => m.issue_alt_text_required(),
  item_empty: () => m.issue_item_empty(),
  too_many_hashtags: () => m.issue_too_many_hashtags(),
  too_many_mentions: () => m.issue_too_many_mentions(),
  media_total_too_large: () => m.issue_media_total_too_large(),
  media_repeated: () => m.issue_media_repeated(),
  too_many_videos: () => m.issue_too_many_videos(),
  image_sides_too_long: () => m.issue_image_sides_too_long(),
  resolution_too_low: () => m.issue_resolution_too_low(),
  duration_too_short: () => m.issue_duration_too_short(),
  duration_too_long: () => m.issue_duration_too_long(),
  media_metadata_missing: () => m.issue_media_metadata_missing(),
  media_kind_unsupported: () => m.issue_media_kind_unsupported(),
  mixed_media_unsupported: () => m.issue_mixed_media_unsupported(),
  no_items: () => m.issue_no_items(),
  invalid_item_roles: () => m.issue_invalid_item_roles(),
  in_past: () => m.issue_in_past(),
  invalid_time_zone: () => m.issue_invalid_time_zone(),
  queue_empty: () => m.issue_queue_empty(),
  queue_full: () => m.issue_queue_full(),
  invalid_repeat: () => m.issue_invalid_repeat(),
  repeat_manual_only: () => m.issue_repeat_manual_only(),
  repeat_blocked: () => m.issue_repeat_blocked(),
  post_type_unavailable: () => m.issue_post_type_unavailable(),
  provider_unavailable: () => m.issue_provider_unavailable(),
  not_ready: () => m.issue_not_ready(),
  media_cleared: () => m.issue_media_cleared(),
  unknown_post_type: () => m.issue_unknown_post_type(),
  too_large: () => m.issue_too_large(),
  tag_unknown: () => m.issue_tag_unknown(),
  setting_required: () => m.issue_setting_required(),
  delay_needs_automatic: () => m.issue_delay_needs_automatic(),
  delay_not_allowed: () => m.issue_delay_not_allowed(),
  delays_too_long: () => m.issue_delays_too_long(),
  rest_too_late: () => m.issue_rest_too_late(),
  forbidden_characters: () => m.issue_forbidden_characters(),
  forum_channel_unsupported: () => m.issue_forum_channel_unsupported(),
  missing_permissions: () => m.issue_missing_permissions(),
  missing_access: () => m.issue_missing_access(),
  business_account_required: () => m.issue_business_account_required(),
  board_gone: () => m.issue_board_gone(),
  cover_type_unsupported: () => m.issue_cover_type_unsupported(),
  cover_too_large: () => m.issue_cover_too_large(),
  after_the_end: () => m.issue_cover_after_the_end(),
  moment_unreadable: () => m.issue_cover_unreadable(),
  moment_too_slow: () => m.issue_cover_too_slow(),
  too_many_moments: () => m.issue_cover_too_many_moments(),
  credits_depleted: () => m.issue_credits_depleted(),
};

export function issueMessage(code: string): string {
  const message = Object.hasOwn(ISSUES, code) ? ISSUES[code] : undefined;
  return message === undefined ? m.issue_generic() : message();
}

const DESTINATION_PATH = /(?:^|\.)destinations\.(\d+)(?:\.|$)/;

export function destinationIndex(path: string): number | null {
  const match = DESTINATION_PATH.exec(path);
  return match?.[1] === undefined ? null : Number(match[1]);
}

export function delaysProblem(content: Content): string | null {
  return delaysTooLong(content) ? issueMessage('delays_too_long') : null;
}

export function itemProblem(content: Content): string | null {
  const { replies, comment } = content;
  const blank = replies.findIndex((reply) => isBlank(reply.doc));
  if (blank !== -1) return m.compose_issue_reply_empty({ position: blank + 1 });
  if (comment !== null && isBlank(comment.doc)) return m.compose_issue_comment_empty();
  return delaysProblem(content);
}
