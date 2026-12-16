import { type ApiErrorCode, toApiRequestError } from '@kronaut/sdk';
import { expect, it } from 'vitest';
import { type WriteOutcome, writeOutcome } from './write-outcome.ts';

const answered = (status: number, code?: string) =>
  toApiRequestError(code === undefined ? undefined : { error: { code, message: '' } }, status);

it.each([
  ['no answer', answered(0), 'keep'],
  ['a server error', answered(503), 'keep'],
  ['a 2xx without a readable body', answered(201), 'keep'],
  ['a thrown non-API error', new TypeError('network down'), 'keep'],
  ['a refusal', answered(422, 'unprocessable'), 'drop'],
  ['a code the client does not know', answered(409, 'something_new'), 'drop'],
  ['a key held for another request', answered(409, 'idempotency_key_reused'), 'forget'],
] as const)('decides %s', (_, error, outcome) => {
  expect(writeOutcome(error)).toBe(outcome);
});

it('needs a decided outcome for every API error code', () => {
  // @ts-expect-error a table that leaves out a code does not compile
  const partial: Record<ApiErrorCode, WriteOutcome> = { internal: 'keep' };
  expect(partial).toBeDefined();
});
