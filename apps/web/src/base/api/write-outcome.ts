import type { ApiErrorCode } from '@kronaut/sdk';
import { errorCode, isAmbiguous } from './errors.ts';

export type WriteOutcome = 'keep' | 'drop' | 'forget';

// keep: the write may have committed, so the resend must replay under the same key.
// drop: the server refused it, so a resend is a new request (unless an earlier attempt is unsettled).
// forget: the server holds the key for a different request, so the key can never replay.
// An answer that was never read (no status, 5xx, a 2xx without a body) is decided before this
// table, so internal and unavailable here only come from a proxy's 4xx without our error body.
const OUTCOME: Readonly<Record<ApiErrorCode, WriteOutcome>> = {
  invalid_request: 'drop',
  unauthenticated: 'drop',
  forbidden: 'drop',
  approval_required: 'drop',
  not_found: 'drop',
  conflict: 'drop',
  version_conflict: 'drop',
  not_editable: 'drop',
  destination_live: 'drop',
  media_in_use: 'drop',
  tag_exists: 'drop',
  tag_limit: 'drop',
  saved_text_exists: 'drop',
  saved_text_limit: 'drop',
  rss_feed_limit: 'drop',
  brand_name_taken: 'drop',
  brand_in_use: 'drop',
  brand_archived: 'drop',
  group_name_taken: 'drop',
  idempotency_key_reused: 'forget',
  idempotency_key_required: 'drop',
  payload_too_large: 'drop',
  unsupported_media_type: 'drop',
  unprocessable: 'drop',
  preflight_failed: 'drop',
  rate_limited: 'drop',
  internal: 'drop',
  unavailable: 'drop',
};

function isKnown(code: string): code is ApiErrorCode {
  return Object.hasOwn(OUTCOME, code);
}

export function writeOutcome(error: unknown): WriteOutcome {
  const code = errorCode(error);
  if (code === 'idempotency_key_reused') return 'forget';
  if (isAmbiguous(error)) return 'keep';
  return isKnown(code) ? OUTCOME[code] : 'drop';
}
