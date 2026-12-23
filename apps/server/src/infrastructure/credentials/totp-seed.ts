import type { Keyring } from '@kronaut/credentials';
import { openValue, sealValue } from './credential-seal.ts';

const PROVIDER = 'totp';
const AAD_VERSION = 1;

export interface SealedTotpSeed {
  readonly ciphertext: Buffer;
  readonly nonce: Buffer;
  readonly wrappedDek: Buffer;
  readonly kekVersion: number;
}

export function sealTotpSeed(keyring: Keyring, userId: string, seed: Uint8Array): SealedTotpSeed {
  const aad = { credentialId: userId, workspaceId: userId, provider: PROVIDER };
  const sealed = sealValue(keyring, aad, Buffer.from(seed).toString('base64'));
  return {
    ciphertext: sealed.ciphertext,
    nonce: sealed.nonce,
    wrappedDek: sealed.wrapped_dek,
    kekVersion: sealed.kek_version,
  };
}

export function openTotpSeed(keyring: Keyring, userId: string, sealed: SealedTotpSeed): Buffer {
  const seed = openValue(keyring, userId, {
    id: userId,
    provider: PROVIDER,
    ciphertext: sealed.ciphertext,
    nonce: sealed.nonce,
    wrapped_dek: sealed.wrappedDek,
    kek_version: sealed.kekVersion,
    aad_v: AAD_VERSION,
  });
  if (typeof seed !== 'string') throw new TypeError('the stored authenticator seed is malformed');
  return Buffer.from(seed, 'base64');
}
