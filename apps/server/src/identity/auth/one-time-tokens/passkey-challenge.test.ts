import { randomBytes } from 'node:crypto';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import { purposeKey } from '../../../base/crypto/crypto.ts';
import { challengeHolds, challengeMark, issueChallenge } from './passkey-challenge.ts';
import { bindingOf } from './signed-token.ts';

const KEY = purposeKey(randomBytes(32), 'passkey-challenge/v1');
const NOW = Temporal.Instant.from('2026-12-29T12:00:00Z');
const OF = { purpose: 'sign_in', binding: bindingOf('0:'), now: NOW } as const;

describe('the challenge a passkey signs (AUTH-07)', () => {
  it('holds for 5 minutes', () => {
    const challenge = issueChallenge(KEY, OF);
    expect(challengeHolds(KEY, challenge, OF)).toBe(true);
    const last = NOW.add({ minutes: 4, seconds: 59 });
    expect(challengeHolds(KEY, challenge, { ...OF, now: last })).toBe(true);
    expect(challengeHolds(KEY, challenge, { ...OF, now: NOW.add({ minutes: 5 }) })).toBe(false);
  });

  it('holds only as it was made: every byte, the key and what it is bound to', () => {
    const challenge = issueChallenge(KEY, OF);
    for (let at = 0; at < challenge.length; at++) {
      const changed = Buffer.from(challenge);
      changed.writeUInt8(changed.readUInt8(at) ^ 1, at);
      expect(challengeHolds(KEY, changed, OF)).toBe(false);
    }
    expect(challengeHolds(KEY, Buffer.concat([challenge, Buffer.alloc(1)]), OF)).toBe(false);
    expect(challengeHolds(KEY, Buffer.alloc(0), OF)).toBe(false);
    expect(challengeHolds(KEY, challenge, { ...OF, binding: bindingOf('1:') })).toBe(false);
    const other = purposeKey(randomBytes(32), 'passkey-challenge/v1');
    expect(challengeHolds(other, challenge, OF)).toBe(false);
  });

  it('is new each time, and its mark holds nothing of it', () => {
    const [one, two] = [issueChallenge(KEY, OF), issueChallenge(KEY, OF)];
    expect(one.equals(two)).toBe(false);
    expect(challengeMark(one)).toMatch(/^[0-9a-f]{32}$/);
    expect(challengeMark(one)).toBe(challengeMark(Buffer.from(one)));
    expect(challengeMark(one)).not.toBe(challengeMark(two));
    expect(one.toString('hex')).not.toContain(challengeMark(one));
  });
});
