import { createHmac } from 'node:crypto';
import type { Temporal } from 'temporal-polyfill';
import { constantTimeEqual } from '../../../base/crypto/crypto.ts';

const STEP_SECONDS = 30;
const DIGITS = 6;
const COUNTER_BYTES = 8;
const CODE = /^\d{6}$/;

export function stepAt(now: Temporal.Instant): number {
  return Math.floor(now.epochMilliseconds / 1000 / STEP_SECONDS);
}

export function totpCode(seed: Uint8Array, step: number): string {
  const counter = Buffer.alloc(COUNTER_BYTES);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac('sha1', seed).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 0x0f;
  const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 10 ** DIGITS;
  return String(value).padStart(DIGITS, '0');
}

interface TotpCheck {
  readonly code: string;
  readonly now: Temporal.Instant;
  readonly lastStep: number | null;
}

export function matchingStep(seed: Uint8Array, { code, now, lastStep }: TotpCheck): number | null {
  const typed = code.replaceAll(/\s/g, '');
  if (!CODE.test(typed)) return null;
  const current = stepAt(now);
  for (const step of [current - 1, current, current + 1]) {
    if (lastStep !== null && step <= lastStep) continue;
    if (constantTimeEqual(Buffer.from(totpCode(seed, step)), Buffer.from(typed))) return step;
  }
  return null;
}
