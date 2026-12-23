import { describe, expect, it } from 'vitest';
import { readRecoveryCode, recoveryCodeHash } from './recovery-code.ts';

const CODE = '0123ABCD4567WXYZ';

describe('recovery codes (AUTH-06)', () => {
  it.each([
    ['as shown', '0123-ABCD-4567-WXYZ'],
    ['in lower case', '0123-abcd-4567-wxyz'],
    ['with spaces', ' 0123 ABCD 4567 WXYZ '],
    ['with O for 0 and I or L for 1', 'OI23-ABCD-4567-WXYZ'],
    ['with a small l for 1', 'ol23abcd4567wxyz'],
  ])('reads a code typed %s', (_how, typed) => {
    expect(readRecoveryCode(typed)).toBe(CODE);
  });

  it.each(['', '0123-ABCD-4567', `${CODE}0`, '0123-ABCD-4567-WXYU', '123456'])(
    'refuses %j',
    (typed) => {
      expect(readRecoveryCode(typed)).toBeNull();
    },
  );

  it('hashes the same code differently for two people', () => {
    const key = Buffer.alloc(32, 7);
    expect(recoveryCodeHash(key, 'a', CODE)).not.toEqual(recoveryCodeHash(key, 'b', CODE));
  });
});
