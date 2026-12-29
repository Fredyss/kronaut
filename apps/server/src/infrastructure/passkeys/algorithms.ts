import { SettingsService } from '@simplewebauthn/server';
import { cose, decodeCredentialPublicKey } from '@simplewebauthn/server/helpers';

const ML_DSA = [-50, -49, -48] as const;
const ES384 = -35;
const RS256 = -257;
const ES256 = -7;

const RSA_MIN_BYTES = 256;

// Most wanted first (PRD-018). ES256 is last, and stays only because phones make nothing else.
export function acceptedAlgorithms(): readonly number[] {
  return [...(SettingsService.runtimeSupportsPQC() ? ML_DSA : []), ES384, RS256, ES256];
}

function longEnough(modulus: Uint8Array): boolean {
  const first = modulus.findIndex((byte) => byte !== 0);
  if (first < 0) return false;
  const bytes = modulus.length - first;
  return bytes > RSA_MIN_BYTES || (bytes === RSA_MIN_BYTES && (modulus[first] ?? 0) >= 0x80);
}

export function algorithmOf(publicKey: Uint8Array): number | null {
  const key = decodeCredentialPublicKey(Uint8Array.from(publicKey));
  const algorithm = key.get(cose.COSEKEYS.alg);
  if (algorithm === undefined || !acceptedAlgorithms().includes(algorithm)) return null;
  if (algorithm !== RS256) return algorithm;
  const modulus = cose.isCOSEPublicKeyRSA(key) ? key.get(cose.COSEKEYS.n) : undefined;
  return modulus !== undefined && longEnough(modulus) ? algorithm : null;
}
