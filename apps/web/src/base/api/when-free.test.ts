import { ApiRequestError } from '@kronaut/sdk';
import { expect, it } from 'vitest';
import { freshPatience, whenFree } from './when-free.ts';

it('does not ask again for an image that took too long', async () => {
  const details = [{ path: 'body', code: 'took_too_long' }];
  const late = new ApiRequestError(503, { error: { code: 'unavailable', message: '', details } });
  let calls = 0;
  const send = () => {
    calls += 1;
    return Promise.reject(late);
  };
  await expect(whenFree(freshPatience(), send)).rejects.toBe(late);
  expect(calls).toBe(1);
});
