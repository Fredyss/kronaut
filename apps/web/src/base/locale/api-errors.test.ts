import { expect, it } from 'vitest';
import { apiErrorMessage } from './api-errors.ts';
import { m } from './i18n.ts';

it.each([
  ['not_found', () => m.error_not_found()],
  ['conflict', () => m.error_changed()],
  ['version_conflict', () => m.error_changed()],
  ['approval_required', () => m.error_approval_required()],
  ['tag_limit', () => m.error_limit_reached()],
  ['idempotency_key_reused', () => m.error_try_again()],
  ['payload_too_large', () => m.error_too_large()],
  ['unauthenticated', () => m.error_invalid_credentials()],
  ['a_code_the_client_does_not_know', () => m.error_generic()],
])('words %s', (code, words) => {
  expect(apiErrorMessage(code)).toBe(words());
});
