import type { ApiErrorCode } from '@kronaut/sdk';
import { m } from './i18n.ts';

const MESSAGE: Readonly<Record<ApiErrorCode, () => string>> = {
  invalid_request: () => m.error_invalid_request(),
  unauthenticated: () => m.error_invalid_credentials(),
  forbidden: () => m.error_forbidden(),
  approval_required: () => m.error_approval_required(),
  not_found: () => m.error_not_found(),
  conflict: () => m.error_changed(),
  version_conflict: () => m.error_changed(),
  not_editable: () => m.error_not_editable(),
  destination_live: () => m.error_destination_live(),
  media_in_use: () => m.error_in_use(),
  media_cleared: () => m.error_media_cleared(),
  media_damaged: () => m.error_media_damaged(),
  tag_exists: () => m.error_generic(),
  tag_limit: () => m.error_limit_reached(),
  saved_text_exists: () => m.error_generic(),
  saved_text_limit: () => m.error_limit_reached(),
  rss_feed_limit: () => m.error_limit_reached(),
  brand_name_taken: () => m.error_generic(),
  brand_in_use: () => m.error_in_use(),
  brand_archived: () => m.channels_brand_archived(),
  group_name_taken: () => m.error_generic(),
  idempotency_key_reused: () => m.error_try_again(),
  idempotency_key_required: () => m.error_generic(),
  payload_too_large: () => m.error_too_large(),
  unsupported_media_type: () => m.error_unsupported_type(),
  unprocessable: () => m.error_invalid_request(),
  preflight_failed: () => m.error_invalid_request(),
  rate_limited: () => m.error_rate_limited(),
  internal: () => m.error_generic(),
  unavailable: () => m.error_unavailable(),
};

function isKnown(code: string): code is ApiErrorCode {
  return Object.hasOwn(MESSAGE, code);
}

export function apiErrorMessage(code: string): string {
  return isKnown(code) ? MESSAGE[code]() : m.error_generic();
}
