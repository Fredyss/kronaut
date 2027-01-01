import type { Keyring } from '@kronaut/credentials';
import { openValue, sealValue } from './credential-seal.ts';

const PROVIDER = 'totp';
const AAD_VERSION = 1;

export type SealedTotpSeed = Omit<ReturnType<typeof sealValue>, 'aad_v'>;

export function sealTotpSeed(keyring: Keyring, userId: string, seed: Buffer): SealedTotpSeed {
  const aad = { credentialId: userId, workspaceId: userId, provider: PROVIDER };
  const { aad_v: _version, ...sealed } = sealValue(keyring, aad, seed.toString('base64'));
  return sealed;
}

export function openTotpSeed(keyring: Keyring, userId: string, sealed: SealedTotpSeed): Buffer {
  const bound = { id: userId, provider: PROVIDER, aad_v: AAD_VERSION };
  const seed = openValue(keyring, userId, { ...sealed, ...bound });
  if (typeof seed !== 'string') throw new TypeError('the stored authenticator seed is malformed');
  return Buffer.from(seed, 'base64');
}
