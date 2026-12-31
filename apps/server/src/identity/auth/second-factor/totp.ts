import { createHmac } from 'node:crypto';
import type { Temporal } from 'temporal-polyfill';
import { constantTimeEqual } from '../../../base/crypto/crypto.ts';

const STEP_SECONDS = 30;
const DIGITS = 6;
const COUNTER_BYTES = 8;
const STEPS_AROUND = 1;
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

// The newest one, so that a code that fits two steps isn't taken for the one used before.
export function matchingStep(
  seed: Uint8Array,
  { code, now }: { readonly code: string; readonly now: Temporal.Instant },
): number | null {
  const typed = code.replaceAll(/\s/g, '');
  if (!CODE.test(typed)) return null;
  const newest = stepAt(now) + STEPS_AROUND;
  for (let step = newest; step >= newest - 2 * STEPS_AROUND; step--) {
    if (constantTimeEqual(Buffer.from(totpCode(seed, step)), Buffer.from(typed))) return step;
  }
  return null;
}

// Judged again under the lock: the code may have run out, or been used, while its request waited for the account.
export function stepCounts(
  step: number,
  { now, lastStep }: { readonly now: Temporal.Instant; readonly lastStep: number | null },
): boolean {
  if (lastStep !== null && step <= lastStep) return false;
  return Math.abs(step - stepAt(now)) <= STEPS_AROUND;
}
