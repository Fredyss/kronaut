import type { Temporal } from 'temporal-polyfill';
import { TOKEN_PREFIX } from '../../../base/crypto/crypto.ts';
import {
  bindingOf,
  issueToken,
  SIGNED_TOKEN_MAX_LENGTH,
  type VerifiedToken,
  verifyToken,
} from './signed-token.ts';

export const RESET_TOKEN_MAX_LENGTH = SIGNED_TOKEN_MAX_LENGTH;

const RESET = { prefix: TOKEN_PREFIX.reset, ttlSeconds: 15 * 60 } as const;

export interface ResetTokenInput {
  readonly userId: string;
  readonly passwordHash: string | null;
  readonly restored: string;
  readonly now: Temporal.Instant;
}

export function resetBinding({
  passwordHash,
  restored,
}: Pick<ResetTokenInput, 'passwordHash' | 'restored'>): Buffer {
  return bindingOf(`${passwordHash ?? ''}|${restored}`);
}

export function issueResetToken(
  key: Uint8Array,
  { userId, now, ...state }: ResetTokenInput,
): string {
  return issueToken(RESET, key, { userId, binding: resetBinding(state), now });
}

export function verifyResetToken(
  key: Uint8Array,
  token: string,
  now: Temporal.Instant,
): VerifiedToken | null {
  return verifyToken(RESET, key, token, now);
}
