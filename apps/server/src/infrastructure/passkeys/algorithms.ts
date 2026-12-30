import { SettingsService } from '@simplewebauthn/server';
import { cose, decodeCredentialPublicKey } from '@simplewebauthn/server/helpers';

type Key = ReturnType<typeof decodeCredentialPublicKey>;

const { COSEKEYS, COSECRV } = cose;
const RSA_MIN_BYTES = 256;

function isBytes(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array && value.length > 0;
}

function onCurve(curve: number) {
  return (key: Key) =>
    cose.isCOSEPublicKeyEC2(key) &&
    key.get(COSEKEYS.crv) === curve &&
    isBytes(key.get(COSEKEYS.x)) &&
    isBytes(key.get(COSEKEYS.y));
}

function ofLength(bytes: number) {
  return (key: Key) => {
    const pub = cose.isCOSEPublicKeyAKP(key) ? key.get(COSEKEYS.pub) : undefined;
    return isBytes(pub) && pub.length === bytes;
  };
}

function longRsa(key: Key): boolean {
  const modulus = cose.isCOSEPublicKeyRSA(key) ? key.get(COSEKEYS.n) : undefined;
  if (modulus === undefined) return false;
  const first = modulus.findIndex((byte) => byte !== 0);
  if (first < 0) return false;
  const bytes = modulus.length - first;
  return bytes > RSA_MIN_BYTES || (bytes === RSA_MIN_BYTES && (modulus[first] ?? 0) >= 0x80);
}

const POST_QUANTUM = [
  { id: cose.COSEALG.ML_DSA_87, fits: ofLength(2592) },
  { id: cose.COSEALG.ML_DSA_65, fits: ofLength(1952) },
  { id: cose.COSEALG.ML_DSA_44, fits: ofLength(1312) },
];

// Most wanted first (PRD-018). ES256 is last, and stays only because phones make nothing else.
const CLASSICAL = [
  { id: cose.COSEALG.ES384, fits: onCurve(COSECRV.P384) },
  { id: cose.COSEALG.RS256, fits: longRsa },
  { id: cose.COSEALG.ES256, fits: onCurve(COSECRV.P256) },
];

function accepted() {
  return [...(SettingsService.runtimeSupportsPQC() ? POST_QUANTUM : []), ...CLASSICAL];
}

export function acceptedAlgorithms(): readonly number[] {
  return accepted().map(({ id }) => id);
}

// The library picks how to check a signature by the kind of key, and never compares that with the algorithm it names.
export function algorithmOf(publicKey: Uint8Array): number | null {
  const key = decodeCredentialPublicKey(Uint8Array.from(publicKey));
  const algorithm = key.get(COSEKEYS.alg);
  const named = accepted().find(({ id }) => id === algorithm);
  return named?.fits(key) === true ? named.id : null;
}
