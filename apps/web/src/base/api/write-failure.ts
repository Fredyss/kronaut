import type { ApiErrorCode } from '@kronaut/sdk';
import { apiErrorMessage } from '../locale/api-errors.ts';
import { m } from '../locale/i18n.ts';
import { detailCodes, type ErrorDetail, errorCode, errorDetails, isAmbiguous } from './errors.ts';

type FailureClass =
  'reauth' | 'step-up' | 'changed' | 'refresh-and-retry' | 'field' | 'ambiguous' | 'generic';

const CLASS: Readonly<Record<ApiErrorCode, FailureClass>> = {
  invalid_request: 'field',
  unauthenticated: 'reauth',
  forbidden: 'generic',
  approval_required: 'generic',
  not_found: 'changed',
  conflict: 'changed',
  version_conflict: 'refresh-and-retry',
  not_editable: 'changed',
  destination_live: 'changed',
  media_in_use: 'changed',
  media_cleared: 'changed',
  media_damaged: 'changed',
  tag_exists: 'field',
  tag_limit: 'generic',
  saved_text_exists: 'field',
  saved_text_limit: 'generic',
  rss_feed_limit: 'generic',
  brand_name_taken: 'field',
  brand_in_use: 'changed',
  brand_archived: 'changed',
  group_name_taken: 'field',
  idempotency_key_reused: 'generic',
  idempotency_key_required: 'generic',
  payload_too_large: 'field',
  unsupported_media_type: 'field',
  unprocessable: 'field',
  preflight_failed: 'field',
  rate_limited: 'generic',
  internal: 'generic',
  unavailable: 'generic',
};

const FIELD_ONLY_WITH_DETAILS: ReadonlySet<string> = new Set(['invalid_request', 'unprocessable']);

function isKnown(code: string): code is ApiErrorCode {
  return Object.hasOwn(CLASS, code);
}

export function failureClass(error: unknown): FailureClass {
  if (isAmbiguous(error)) return 'ambiguous';
  const code = errorCode(error);
  if (!isKnown(code)) return 'generic';
  if (code === 'forbidden' && detailCodes(error).includes('reauth_required')) return 'step-up';
  if (FIELD_ONLY_WITH_DETAILS.has(code) && errorDetails(error).length === 0) return 'generic';
  return CLASS[code];
}

export type WriteOutcome = 'keep' | 'drop' | 'forget';

// A key's fate follows from the class, so the two can't disagree: only an answer that may hide a
// commit keeps the key, and a key the server holds for another request can never replay.
export function writeOutcome(error: unknown): WriteOutcome {
  if (failureClass(error) === 'ambiguous') return 'keep';
  return errorCode(error) === 'idempotency_key_reused' ? 'forget' : 'drop';
}

export interface Says {
  readonly codes?: { readonly [C in ApiErrorCode]?: () => string };
  readonly details?: Readonly<Record<string, () => string>>;
}

export type Failure =
  | { readonly class: 'reauth' }
  | { readonly class: 'step-up'; readonly text: string }
  | { readonly class: 'changed'; readonly code: string; readonly text: string }
  | {
      readonly class: 'field';
      readonly code: string;
      readonly fields: readonly ErrorDetail[];
      readonly text: string;
    }
  | { readonly class: 'ambiguous'; readonly text: string }
  | { readonly class: 'generic'; readonly code: string; readonly text: string };

// Null while there is nothing to tell apart from the retry notice or the sign-in page.
export function refusedText(failure: Failure | null): string | null {
  if (failure === null || failure.class === 'reauth' || failure.class === 'ambiguous') return null;
  return failure.text;
}

export function failureText(error: unknown, says: Says = {}): string {
  const code = errorCode(error);
  const byCode = isKnown(code) ? says.codes?.[code] : undefined;
  if (byCode !== undefined) return byCode();
  const details = detailCodes(error);
  const byDetail = Object.entries(says.details ?? {}).find(([detail]) => details.includes(detail));
  return byDetail === undefined ? apiErrorMessage(code) : byDetail[1]();
}

export function failureOf(error: unknown, says?: Says): Failure {
  const kind = failureClass(error);
  if (kind === 'reauth') return { class: 'reauth' };
  if (kind === 'ambiguous') return { class: kind, text: m.error_unconfirmed() };
  const text = failureText(error, says);
  const code = errorCode(error);
  switch (kind) {
    case 'step-up':
      return { class: kind, text };
    case 'field':
      return { class: 'field', code, fields: errorDetails(error), text };
    case 'refresh-and-retry':
    case 'changed':
      return { class: 'changed', code, text };
    default:
      return { class: 'generic', code, text };
  }
}

interface Step {
  readonly problem: string | null;
  readonly asksPassword: boolean;
}

// For a write that may first ask for the password.
export function stepOf(error: unknown, says: Says): Step {
  const failure = error === null ? null : failureOf(error, says);
  if (failure === null || failure.class === 'reauth') return { problem: null, asksPassword: false };
  if (failure.class === 'step-up') return { problem: null, asksPassword: true };
  return { problem: failure.text, asksPassword: false };
}
