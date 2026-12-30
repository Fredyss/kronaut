import { createPublicKey } from 'node:crypto';
import { SettingsService } from '@simplewebauthn/server';
import { cose, decodeCredentialPublicKey, isoBase64URL } from '@simplewebauthn/server/helpers';

type Key = ReturnType<typeof decodeCredentialPublicKey>;

const { COSEKEYS, COSECRV } = cose;
const RSA_MIN_BYTES = 256;
const RSA_MAX_BYTES = 1024;
const RSA_EXPONENT_MAX_BYTES = 8;

function isBytes(value: unknown): value is Uint8Array {
  return value instanceof Uint8Array && value.length > 0;
}

// Importing the key is what tells whether its point lies on the curve.
function onCurve({
  id,
  crv,
  bytes,
}: {
  readonly id: number;
  readonly crv: string;
  readonly bytes: number;
}) {
  return (key: Key) => {
    if (!cose.isCOSEPublicKeyEC2(key) || key.get(COSEKEYS.crv) !== id) return false;
    const [x, y] = [key.get(COSEKEYS.x), key.get(COSEKEYS.y)];
    if (!isBytes(x) || !isBytes(y) || x.length !== bytes || y.length !== bytes) return false;
    const point = { x: isoBase64URL.fromBuffer(x), y: isoBase64URL.fromBuffer(y) };
    createPublicKey({ key: { kty: 'EC', crv, ...point }, format: 'jwk' });
    return true;
  };
}

function ofLength(bytes: number) {
  return (key: Key) => {
    const pub = cose.isCOSEPublicKeyAKP(key) ? key.get(COSEKEYS.pub) : undefined;
    return isBytes(pub) && pub.length === bytes;
  };
}

function withoutZeros(value: Uint8Array): Uint8Array {
  const first = value.findIndex((byte) => byte !== 0);
  return first < 0 ? new Uint8Array() : value.subarray(first);
}

function isOdd(value: Uint8Array): boolean {
  return ((value.at(-1) ?? 0) & 1) === 1;
}

function longRsa(key: Key): boolean {
  if (!cose.isCOSEPublicKeyRSA(key)) return false;
  const [n, e] = [key.get(COSEKEYS.n), key.get(COSEKEYS.e)];
  if (!isBytes(n) || !isBytes(e)) return false;
  const modulus = withoutZeros(n);
  const exponent = withoutZeros(e);
  const isOne = exponent.length === 1 && exponent[0] === 1;
  if (!isOdd(modulus) || !isOdd(exponent) || isOne || exponent.length > RSA_EXPONENT_MAX_BYTES) {
    return false;
  }
  if (modulus.length > RSA_MAX_BYTES) return false;
  return (
    modulus.length > RSA_MIN_BYTES ||
    (modulus.length === RSA_MIN_BYTES && (modulus[0] ?? 0) >= 0x80)
  );
}

const POST_QUANTUM = [
  { id: cose.COSEALG.ML_DSA_87, fits: ofLength(2592) },
  { id: cose.COSEALG.ML_DSA_65, fits: ofLength(1952) },
  { id: cose.COSEALG.ML_DSA_44, fits: ofLength(1312) },
];

// Most wanted first (PRD-018). ES256 is last, and stays only because phones make nothing else.
const CLASSICAL = [
  { id: cose.COSEALG.ES384, fits: onCurve({ id: COSECRV.P384, crv: 'P-384', bytes: 48 }) },
  { id: cose.COSEALG.RS256, fits: longRsa },
  { id: cose.COSEALG.ES256, fits: onCurve({ id: COSECRV.P256, crv: 'P-256', bytes: 32 }) },
];

function accepted() {
  return [...(SettingsService.runtimeSupportsPQC() ? POST_QUANTUM : []), ...CLASSICAL];
}

export function acceptedAlgorithms(): readonly number[] {
  return accepted().map(({ id }) => id);
}

// Throws for a key that can't be read. The library picks how to check a signature by the kind of key, and never compares that with the algorithm it names.
export function algorithmOf(publicKey: Uint8Array): number | null {
  const key = decodeCredentialPublicKey(Uint8Array.from(publicKey));
  const algorithm = key.get(COSEKEYS.alg);
  const named = accepted().find(({ id }) => id === algorithm);
  return named?.fits(key) === true ? named.id : null;
}
