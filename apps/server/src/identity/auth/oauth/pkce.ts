import { createHash } from 'node:crypto';
import { constantTimeEqual } from '../../../base/crypto/crypto.ts';

const VERIFIER = /^[A-Za-z0-9._~-]{43,128}$/;
export const CODE_CHALLENGE = /^[A-Za-z0-9_-]{43}$/;

export function s256Matches(verifier: string, challenge: string): boolean {
  if (!VERIFIER.test(verifier) || !CODE_CHALLENGE.test(challenge)) return false;
  const derived = createHash('sha256').update(verifier, 'ascii').digest('base64url');
  return constantTimeEqual(Buffer.from(derived, 'ascii'), Buffer.from(challenge, 'ascii'));
}
