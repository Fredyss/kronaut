// @vitest-environment happy-dom

import { toApiRequestError } from '@kronaut/sdk';
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useWriteKeys, type WriteKey } from './write-key.ts';

function sent(write: WriteKey): string {
  let key = '';
  void write.send({ path: {} }, async ({ headers }) => {
    key = headers['Idempotency-Key'];
  });
  return key;
}

it('gives each target its own key, so one target settling leaves the others alone', () => {
  const { result } = renderHook(() => useWriteKeys('delete'));
  const a = result.current('a');
  const b = result.current('b');
  const firstA = sent(a);
  const firstB = sent(b);
  expect(firstB).not.toBe(firstA);
  a.failed(toApiRequestError(undefined, 0));
  b.done();
  expect(sent(result.current('a'))).toBe(firstA);
  expect(sent(result.current('b'))).not.toBe(firstB);
});
