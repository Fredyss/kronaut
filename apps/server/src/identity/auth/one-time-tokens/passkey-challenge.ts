import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { Temporal } from 'temporal-polyfill';
import { constantTimeEqual } from '../../../base/crypto/crypto.ts';

const TTL_SECONDS = 5 * 60;
const RANDOM_BYTES = 16;
const EXPIRY_BYTES = 8;
const SIGNED_BYTES = RANDOM_BYTES + EXPIRY_BYTES;
const MAC_BYTES = 32;
const MARK_HEX = 32;

// The device signs the challenge and the browser sends it back inside the answer, so the server stores nothing.
export interface ChallengeOf {
  readonly purpose: 'sign_in' | 'confirm' | 'add';
  readonly binding: Uint8Array;
  readonly now: Temporal.Instant;
}

function epochSeconds(now: Temporal.Instant): bigint {
  return BigInt(Math.floor(now.epochMilliseconds / 1000));
}

function mac(key: Uint8Array, signed: Uint8Array, { purpose, binding }: ChallengeOf): Buffer {
  return createHmac('sha256', key).update(signed).update(binding).update(purpose).digest();
}

export function issueChallenge(key: Uint8Array, of: ChallengeOf): Buffer {
  const signed = Buffer.concat([randomBytes(RANDOM_BYTES), Buffer.alloc(EXPIRY_BYTES)]);
  signed.writeBigUInt64BE(epochSeconds(of.now) + BigInt(TTL_SECONDS), RANDOM_BYTES);
  return Buffer.concat([signed, mac(key, signed, of)]);
}

export function challengeHolds(key: Uint8Array, challenge: Buffer, of: ChallengeOf): boolean {
  if (challenge.length !== SIGNED_BYTES + MAC_BYTES) return false;
  const signed = challenge.subarray(0, SIGNED_BYTES);
  if (!constantTimeEqual(mac(key, signed, of), challenge.subarray(SIGNED_BYTES))) return false;
  return signed.readBigUInt64BE(RANDOM_BYTES) > epochSeconds(of.now);
}

export function challengeMark(challenge: Uint8Array): string {
  return createHash('sha256').update(challenge).digest('hex').slice(0, MARK_HEX);
}
