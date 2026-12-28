import { toApiRequestError } from '@kronaut/sdk';
import { expect, it } from 'vitest';
import { m } from '../locale/i18n.ts';
import { failureClass, failureOf, refusedText, writeOutcome } from './write-failure.ts';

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

it.each([
  ['no answer', answered(0), 'keep'],
  ['a server error', answered(503), 'keep'],
  ['a 2xx without a readable body', answered(201), 'keep'],
  ['a thrown non-API error', new TypeError('network down'), 'keep'],
  ['a refusal', answered(422, 'unprocessable'), 'drop'],
  ['a bodyless 4xx', answered(408), 'drop'],
  ['a code the client does not know', answered(409, 'something_new'), 'drop'],
  ['a key held for another request', answered(409, 'idempotency_key_reused'), 'forget'],
] as const)('decides the key after %s', (_, error, outcome) => {
  expect(writeOutcome(error)).toBe(outcome);
});

it('has words for every refusal, a step-up included, and none while the outcome is open', () => {
  const reauth = [{ path: '', code: 'reauth_required' }];
  expect(refusedText(failureOf(answered(403, 'forbidden', reauth)))).toBe(m.error_forbidden());
  expect(refusedText(failureOf(answered(503, 'unavailable')))).toBeNull();
  expect(refusedText(failureOf(answered(401, 'unauthenticated')))).toBeNull();
  expect(refusedText(null)).toBeNull();
});
