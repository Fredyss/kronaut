import { type ApiErrorCode, toApiRequestError } from '@kronaut/sdk';
import { expect, it } from 'vitest';
import { m } from '../locale/i18n.ts';
import { failureClass, failureOf } from './write-failure.ts';
import { writeOutcome } from './write-outcome.ts';

const answered = (status: number, code?: string, details?: { path: string; code: string }[]) =>
  toApiRequestError(
    code === undefined
      ? undefined
      : { error: { code, message: '', ...(details ? { details } : {}) } },
    status,
  );

it.each<[string, unknown, ReturnType<typeof failureClass>]>([
  ['no answer', new TypeError('network down'), 'ambiguous'],
  ['a 5xx', answered(503), 'ambiguous'],
  ['a 2xx without a readable body', answered(201), 'ambiguous'],
  ['a 408 without a body, which is not ambiguous', answered(408), 'generic'],
  ['a 401', answered(401, 'unauthenticated'), 'reauth'],
  ['a step-up', answered(403, 'forbidden', [{ path: '', code: 'reauth_required' }]), 'step-up'],
  ['a plain 403', answered(403, 'forbidden'), 'generic'],
  ['a missing row', answered(404, 'not_found'), 'changed'],
  ['a conflict', answered(409, 'conflict'), 'changed'],
  ['a stale version', answered(409, 'version_conflict'), 'refresh-and-retry'],
  ['a key held for another request', answered(409, 'idempotency_key_reused'), 'generic'],
  ['a taken name', answered(409, 'tag_exists'), 'field'],
  [
    'a 422 with field details',
    answered(422, 'unprocessable', [{ path: 'body.name', code: 'too_long' }]),
    'field',
  ],
  ['a 422 without details', answered(422, 'unprocessable'), 'generic'],
  ['a code the client does not know', answered(409, 'something_new'), 'generic'],
])('classes %s', (_name, error, expected) => {
  expect(failureClass(error)).toBe(expected);
});

it.each([
  ['an in-progress refusal', answered(409, 'conflict')],
  ['a rate limit', answered(429, 'rate_limited')],
])('keeps %s of a resend unconfirmed while the first attempt is unsettled', (_name, error) => {
  expect(failureClass(error, true)).toBe('ambiguous');
  expect(failureOf(error, {}, true)).toEqual({ class: 'ambiguous', text: m.error_unconfirmed() });
});

it('words a failure by code, then by detail, then by the base table', () => {
  const says = {
    codes: { tag_exists: () => 'taken' },
    details: { too_long: () => 'too long' },
  };
  expect(failureOf(answered(409, 'tag_exists'), says)).toMatchObject({ text: 'taken' });
  const long = answered(422, 'unprocessable', [{ path: 'body.name', code: 'too_long' }]);
  expect(failureOf(long, says)).toMatchObject({ class: 'field', text: 'too long' });
  expect(failureOf(answered(404, 'not_found'), says)).toMatchObject({ text: m.error_not_found() });
});

const EVERY_CODE: Readonly<Record<ApiErrorCode, true>> = {
  invalid_request: true,
  unauthenticated: true,
  forbidden: true,
  approval_required: true,
  not_found: true,
  conflict: true,
  version_conflict: true,
  not_editable: true,
  destination_live: true,
  media_in_use: true,
  tag_exists: true,
  tag_limit: true,
  saved_text_exists: true,
  saved_text_limit: true,
  rss_feed_limit: true,
  brand_name_taken: true,
  brand_in_use: true,
  brand_archived: true,
  group_name_taken: true,
  idempotency_key_reused: true,
  idempotency_key_required: true,
  payload_too_large: true,
  unsupported_media_type: true,
  unprocessable: true,
  preflight_failed: true,
  rate_limited: true,
  internal: true,
  unavailable: true,
};

it.each(Object.keys(EVERY_CODE))('keeps the key whenever %s reads as maybe done', (code) => {
  const error = answered(400, code);
  if (failureClass(error) === 'ambiguous') expect(writeOutcome(error)).toBe('keep');
});
