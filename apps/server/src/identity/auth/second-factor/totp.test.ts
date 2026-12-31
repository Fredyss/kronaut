import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { matchingStep, stepAt, stepCounts, totpCode } from './totp.ts';

const SEED = Buffer.from('12345678901234567890', 'ascii');
const at = (seconds: number) => Temporal.Instant.fromEpochMilliseconds(seconds * 1000);

describe('authenticator codes (AUTH-06)', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('matches RFC 6238 at %i s', (seconds, code) => {
    expect(totpCode(SEED, stepAt(at(seconds)))).toBe(code);
  });

  it('takes the current step and one on either side', () => {
    const now = at(3000);
    const seen = [-2, -1, 0, 1, 2].map((shift) =>
      matchingStep(SEED, { code: totpCode(SEED, 100 + shift), now }),
    );
    expect(seen).toEqual([null, 99, 100, 101, null]);
  });

  it('refuses a step that was already used, and every earlier one', () => {
    const check = (step: number) => stepCounts(step, { now: at(3000), lastStep: 100 });
    expect([99, 100, 101].map(check)).toEqual([false, false, true]);
  });

  it('refuses a step that is no longer, or not yet, beside the current one', () => {
    const check = (step: number) => stepCounts(step, { now: at(3000), lastStep: null });
    expect([98, 99, 100, 101, 102].map(check)).toEqual([false, true, true, true, false]);
  });

  it('reads a code typed with a space and nothing else', () => {
    const code = totpCode(SEED, 100);
    const check = (typed: string) => matchingStep(SEED, { code: typed, now: at(3000) });
    expect(check(` ${code.slice(0, 3)} ${code.slice(3)} `)).toBe(100);
    expect(['', code.slice(1), `${code}0`, 'abcdef'].map(check)).toEqual([null, null, null, null]);
  });
});
