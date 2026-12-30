import {
  createHash,
  generateKeyPairSync,
  type JsonWebKey,
  type KeyObject,
  randomBytes,
  sign,
} from 'node:crypto';
import { isoCBOR } from '@simplewebauthn/server/helpers';
import type { PasskeyAnswer } from './answer.ts';
import type { NewPasskeyAnswer } from './new-passkey.ts';
import type { PasskeySite } from './site.ts';

const FLAG = { present: 1, verified: 4, maySync: 8, backedUp: 16, holdsKey: 64 } as const;
const AAGUID = Buffer.alloc(16);
const COSE = { kty: 1, alg: 3, crv: -1, x: -2, y: -3, n: -1, e: -2, pub: -1 } as const;

interface Made {
  readonly privateKey: KeyObject;
  readonly publicKey: KeyObject;
}

interface Kind {
  readonly id: number;
  readonly digest: string | null;
  make(): Made;
  cose(jwk: JsonWebKey): [number, number | Uint8Array<ArrayBuffer>][];
}

function part(value: string | undefined): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(Buffer.from(value ?? '', 'base64url'));
}

function curve(id: number, namedCurve: string, crv: number, digest: string): Kind {
  return {
    ...{ id, digest },
    make: () => generateKeyPairSync('ec', { namedCurve }),
    cose: ({ x, y }) => [
      [COSE.kty, 2],
      [COSE.crv, crv],
      [COSE.x, part(x)],
      [COSE.y, part(y)],
    ],
  };
}

function rsa(modulusLength: number): Kind {
  return {
    ...{ id: -257, digest: 'sha256' },
    make: () => generateKeyPairSync('rsa', { modulusLength }),
    cose: ({ n, e }) => [
      [COSE.kty, 3],
      [COSE.n, part(n)],
      [COSE.e, part(e)],
    ],
  };
}

function lattice(id: number, make: () => Made): Kind {
  return {
    ...{ id, digest: null, make },
    cose: ({ pub }) => [
      [COSE.kty, 7],
      [COSE.pub, part(typeof pub === 'string' ? pub : undefined)],
    ],
  };
}

const KINDS = {
  'ML-DSA-87': lattice(-50, () => generateKeyPairSync('ml-dsa-87')),
  'ML-DSA-65': lattice(-49, () => generateKeyPairSync('ml-dsa-65')),
  'ML-DSA-44': lattice(-48, () => generateKeyPairSync('ml-dsa-44')),
  ES384: curve(-35, 'P-384', 2, 'sha384'),
  RS256: rsa(2048),
  ES256: curve(-7, 'P-256', 1, 'sha256'),
  'RS256 short': rsa(1024),
  'RS256 one bit short': rsa(2047),
  P521: curve(-7, 'P-521', 3, 'sha256'),
  EdDSA: {
    ...{ id: -8, digest: null },
    make: () => generateKeyPairSync('ed25519'),
    cose: ({ x }) => [
      [COSE.kty, 1],
      [COSE.crv, 6],
      [COSE.x, part(x)],
    ],
  },
} satisfies Record<string, Kind>;

export const MISLABELLED = [
  ['EdDSA', 'ES256'],
  ['EdDSA', 'ES384'],
  ['ES256', 'ES384'],
  ['ES384', 'ES256'],
  ['P521', 'ES256'],
  ['RS256', 'ES256'],
  ['ES256', 'RS256'],
  ['ES256', 'ML-DSA-44'],
  ['ML-DSA-44', 'ML-DSA-65'],
  ['ML-DSA-65', 'ML-DSA-87'],
  ['ML-DSA-87', 'ML-DSA-44'],
] as const satisfies readonly (readonly [TestAlgorithm, TestAlgorithm])[];

export type TestAlgorithm = keyof typeof KINDS;

export interface TestPasskey {
  readonly privateKey: KeyObject;
  readonly credentialId: Buffer;
  readonly publicKey: Buffer;
  readonly algorithm: number;
  readonly synced: boolean;
  sign(data: Uint8Array): Buffer;
}

// `named` puts the label of another algorithm on the key, which then signs as that one where it can.
export function makeTestPasskey(
  name: TestAlgorithm = 'ES256',
  {
    synced = true,
    named = name,
  }: { readonly synced?: boolean; readonly named?: TestAlgorithm } = {},
): TestPasskey {
  const kind: Kind = KINDS[name];
  const { privateKey, publicKey } = kind.make();
  const jwk = publicKey.export({ format: 'jwk' });
  const { id: algorithm, digest: wanted } = KINDS[named];
  const digest = kind.digest === null ? null : (wanted ?? kind.digest);
  const cose = new Map([...kind.cose(jwk), [COSE.alg, algorithm] as const]);
  return {
    privateKey,
    credentialId: randomBytes(32),
    publicKey: Buffer.from(isoCBOR.encode(cose)),
    ...{ algorithm, synced },
    sign: (data) => sign(digest, data, privateKey),
  };
}

export interface Asked {
  readonly site: PasskeySite;
  readonly challenge: Uint8Array | string;
}

// What a browser and a device answer; each field here is one that a test gets wrong on purpose.
export interface Tweaks {
  readonly clientData?: Readonly<Record<string, unknown>>;
  readonly rpId?: string;
  readonly present?: boolean;
  readonly verified?: boolean;
  readonly synced?: boolean;
  readonly backedUp?: boolean;
  readonly counter?: number;
}

function clientDataOf(type: string, { site, challenge }: Asked, tweaks: Tweaks): Buffer {
  const signed =
    typeof challenge === 'string' ? challenge : Buffer.from(challenge).toString('base64url');
  const data = { type, challenge: signed, origin: site.origin, crossOrigin: false };
  return Buffer.from(JSON.stringify({ ...data, ...tweaks.clientData }));
}

function deviceData(
  passkey: TestPasskey,
  { site }: Asked,
  tweaks: Tweaks,
  holdsKey: boolean,
): Buffer {
  const synced = tweaks.synced ?? passkey.synced;
  const flags =
    (tweaks.present === false ? 0 : FLAG.present) |
    (tweaks.verified === false ? 0 : FLAG.verified) |
    (synced ? FLAG.maySync : 0) |
    ((tweaks.backedUp ?? synced) ? FLAG.backedUp : 0) |
    (holdsKey ? FLAG.holdsKey : 0);
  const head = Buffer.alloc(5);
  head.writeUInt8(flags);
  head.writeUInt32BE(tweaks.counter ?? 0, 1);
  const host = createHash('sha256')
    .update(tweaks.rpId ?? site.rpId)
    .digest();
  return Buffer.concat([host, head]);
}

function signedBytes(deviceBytes: Buffer, clientData: Buffer): Buffer {
  return Buffer.concat([deviceBytes, createHash('sha256').update(clientData).digest()]);
}

export function answerWith(
  passkey: TestPasskey,
  asked: Asked & { readonly userHandle: Uint8Array | null },
  tweaks: Tweaks = {},
): PasskeyAnswer {
  const clientData = clientDataOf('webauthn.get', asked, tweaks);
  const deviceBytes = deviceData(passkey, asked, tweaks, false);
  const id = passkey.credentialId.toString('base64url');
  const { userHandle } = asked;
  return {
    ...{ id, rawId: id, type: 'public-key' },
    response: {
      clientDataJSON: clientData.toString('base64url'),
      authenticatorData: deviceBytes.toString('base64url'),
      signature: passkey.sign(signedBytes(deviceBytes, clientData)).toString('base64url'),
      ...(userHandle === null ? {} : { userHandle: Buffer.from(userHandle).toString('base64url') }),
    },
  };
}

export interface Attested {
  readonly format?: string;
  readonly certificates?: readonly Uint8Array<ArrayBuffer>[];
}

export function registerWith(
  passkey: TestPasskey,
  asked: Asked,
  tweaks: Tweaks & Attested = {},
): NewPasskeyAnswer {
  const clientData = clientDataOf('webauthn.create', asked, tweaks);
  const { credentialId, publicKey, algorithm } = passkey;
  const idLength = Buffer.alloc(2);
  idLength.writeUInt16BE(credentialId.length);
  const deviceBytes = Buffer.concat([
    deviceData(passkey, asked, tweaks, true),
    ...[AAGUID, idLength, credentialId, publicKey],
  ]);
  const { format = 'none', certificates } = tweaks;
  const statement = new Map<string, number | Uint8Array<ArrayBuffer> | Uint8Array<ArrayBuffer>[]>();
  if (format !== 'none') {
    statement.set('alg', algorithm);
    statement.set('sig', Uint8Array.from(passkey.sign(signedBytes(deviceBytes, clientData))));
  }
  if (certificates !== undefined) statement.set('x5c', [...certificates]);
  const attestation = isoCBOR.encode(
    new Map<string, string | Uint8Array<ArrayBuffer> | typeof statement>([
      ['fmt', format],
      ['attStmt', statement],
      ['authData', Uint8Array.from(deviceBytes)],
    ]),
  );
  const id = credentialId.toString('base64url');
  return {
    ...{ id, rawId: id, type: 'public-key' },
    response: {
      clientDataJSON: clientData.toString('base64url'),
      attestationObject: Buffer.from(attestation).toString('base64url'),
    },
  };
}
