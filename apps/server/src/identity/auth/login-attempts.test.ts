import { describe, expect, it } from 'vitest';
import { ACCOUNT_LIMIT, PAIR_LIMIT, waitAfter } from './login-attempts.ts';

describe('waitAfter', () => {
  it.each([
    [1, 0],
    [4, 0],
    [5, 2],
    [6, 4],
    [9, 32],
    [10, 60],
    [500, 60],
  ])('after wrong password %i from one address waits %i s', (count, seconds) => {
    expect(waitAfter(PAIR_LIMIT, count)).toBe(seconds);
  });

  it.each([
    [99, 0],
    [100, 2],
    [104, 32],
    [105, 60],
    [5000, 60],
  ])('after wrong password %i on one account waits %i s', (count, seconds) => {
    expect(waitAfter(ACCOUNT_LIMIT, count)).toBe(seconds);
  });
});
