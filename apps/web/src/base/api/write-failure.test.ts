import { toApiRequestError } from '@kronaut/sdk';
import { expect, it } from 'vitest';
import { m } from '../locale/i18n.ts';
import { type FailureClass, failureClass, failureOf } from './write-failure.ts';

const answered = (status: number, code?: string, details?: { path: string; code: string }[]) =>
  toApiRequestError(
    code === undefined
      ? undefined
      : { error: { code, message: '', ...(details ? { details } : {}) } },
    status,
  );

it.each<[string, unknown, FailureClass]>([
  ['no answer', new TypeError('network down'), 'ambiguous'],
  ['a 5xx', answered(503), 'ambiguous'],
  ['a 2xx without a readable body', answered(201), 'ambiguous'],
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
