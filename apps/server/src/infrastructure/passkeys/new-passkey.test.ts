import { randomBytes } from 'node:crypto';
import { isoCBOR } from '@simplewebauthn/server/helpers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type NewPasskeyAnswer, NewPasskeyAnswerSchema, readNewPasskey } from './new-passkey.ts';
import {
  type Attested,
  MISLABELLED,
  makeTestPasskey,
  registerWith,
  type TestPasskey,
  type Tweaks,
} from './testing.ts';

const SITE = { rpId: 'kronaut.example.test', origin: 'https://kronaut.example.test' };
const CHALLENGE = randomBytes(56);
const UNSUPPORTED = { kind: 'refused', reason: 'unsupported' };

// Signed by a certificate that names a revocation list at http://crl.kronaut.example.test/list.crl. The library accepts it.
const RECORDED_CHALLENGE = Buffer.from('a recorded challenge');
const RECORDED: NewPasskeyAnswer = {
  id: 'ScT_r_JlC2mtHMSRkNiAyphNQU-jPvsCjb1dSEFiPkg',
  rawId: 'ScT_r_JlC2mtHMSRkNiAyphNQU-jPvsCjb1dSEFiPkg',
  type: 'public-key',
  response: {
    clientDataJSON:
      'eyJ0eXBlIjoid2ViYXV0aG4uY3JlYXRlIiwiY2hhbGxlbmdlIjoiWVNCeVpXTnZjbVJsWkNCamFHRnNiR1Z1WjJVIiwib3JpZ2luIjoiaHR0cHM6Ly9rcm9uYXV0LmV4YW1wbGUudGVzdCIsImNyb3NzT3JpZ2luIjpmYWxzZX0',
    attestationObject:
      'o2NmbXRmcGFja2VkZ2F0dFN0bXSjY2FsZyZjc2lnWEgwRgIhAPoiW2-0yCbEpo-BTrwMnqtVeJ_Wp6h105Cu5WyN6PYCAiEArNSPZHahhMP4Caa4nxHVmG_91emjq_rHyBMswCjTwBhjeDVjgVkCLTCCAikwggHQoAMCAQICFAVVpqnNEKuyHRKjnkD2LXNa43SGMAoGCCqGSM49BAMCMF4xCzAJBgNVBAYTAlNLMRUwEwYDVQQKDAxLcm9uYXV0IHRlc3QxIjAgBgNVBAsMGUF1dGhlbnRpY2F0b3IgQXR0ZXN0YXRpb24xFDASBgNVBAMMC1Rlc3QgZGV2aWNlMCAXDTI2MTIyOTE4NTcyNVoYDzIxMjYxMjA1MTg1NzI1WjBeMQswCQYDVQQGEwJTSzEVMBMGA1UECgwMS3JvbmF1dCB0ZXN0MSIwIAYDVQQLDBlBdXRoZW50aWNhdG9yIEF0dGVzdGF0aW9uMRQwEgYDVQQDDAtUZXN0IGRldmljZTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABJ5hhPzYHEscu3pfNWyCY4d-gkNRubuG1X1V5DVuKVv2fXWFJaVoylpxKlMXbdbN_WLlqKJYS_nVfNyLJE8tueGjajBoMAwGA1UdEwEB_wQCMAAwOQYDVR0fBDIwMDAuoCygKoYoaHR0cDovL2NybC5rcm9uYXV0LmV4YW1wbGUudGVzdC9saXN0LmNybDAdBgNVHQ4EFgQULNko-sOcbXBCrQsiSl-w1OOhLp0wCgYIKoZIzj0EAwIDRwAwRAIgQ3CKIwkCMjkIiNd9FoeMMIJSo1jNgVr3CHpRKbErwJQCICVH5-vS7Pl0s6-YsEp-IBic6ARVJv-ZeYUtQ4uo-OzNaGF1dGhEYXRhWKRZ1hpM20XuWfcvl91x1NkGVTd3RcLzbEVrfqEqJmf8610AAAAAAAAAAAAAAAAAAAAAAAAAAAAgScT_r_JlC2mtHMSRkNiAyphNQU-jPvsCjb1dSEFiPkilAQIgASFYIGSmkJZkz_1LWH9tEZDJuOGp68-Ruz1aEvVCtkNdVB7UIlggoXBJ-pFGAYl1iDYHQ8EVI8sABh3Z2yUt5gcu8CEkwkADJg',
  },
};

function read(answer: NewPasskeyAnswer, challenge: Uint8Array = CHALLENGE) {
  return readNewPasskey(answer, { site: SITE, challenge: (signed) => signed.equals(challenge) });
}

function register(passkey: TestPasskey, tweaks: Tweaks & Attested = {}): NewPasskeyAnswer {
  return registerWith(passkey, { site: SITE, challenge: CHALLENGE }, tweaks);
}

type Parts = [number, number | string | Uint8Array<ArrayBuffer>][];

const bytes = (length: number, last = 1) => {
  const made = new Uint8Array(length).fill(0xc1);
  made[length - 1] = last;
  return made;
};
const onP256 = (...point: Parts): Parts => [[1, 2], [3, -7], [-1, 1], ...point];
const onP384 = (...point: Parts): Parts => [[1, 2], [3, -35], [-1, 2], ...point];
const rsa = (...rest: Parts): Parts => [[1, 3], [3, -257], ...rest];
const EXPONENT: Parts[number] = [-2, Uint8Array.of(1, 0, 1)];

const NEVER_USABLE: [string, Parts][] = [
  ['an ES256 key without its point', onP256()],
  ['an ES256 key with half its point', onP256([-2, bytes(32)])],
  ['an ES256 key with a point of two bytes', onP256([-2, bytes(1)], [-3, bytes(1)])],
  ['an ES256 key whose point is not on the curve', onP256([-2, bytes(32)], [-3, bytes(32)])],
  ['an ES384 key with a point for ES256', onP384([-2, bytes(32)], [-3, bytes(32)])],
  ['an ES384 key whose point is not on the curve', onP384([-2, bytes(48)], [-3, bytes(48)])],
  ['an RS256 key without an exponent', rsa([-1, bytes(256)])],
  ['an RS256 key with the exponent 1', rsa([-1, bytes(256)], [-2, Uint8Array.of(0, 0, 1)])],
  ['an RS256 key with an even exponent', rsa([-1, bytes(256)], [-2, Uint8Array.of(1, 0, 0)])],
  ['an RS256 key with an even modulus', rsa([-1, bytes(256, 2)], EXPONENT)],
  ['an RS256 key too long to check', rsa([-1, bytes(1025)], EXPONENT)],
  [
    'a text for an ML-DSA key',
    [
      [1, 7],
      [3, -48],
      [-1, 'x'.repeat(1312)],
    ],
  ],
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe('reading a new passkey (AUTH-07)', () => {
  it.each(['ML-DSA-87', 'ML-DSA-65', 'ML-DSA-44', 'ES384', 'RS256', 'ES256'] as const)(
    'takes a new passkey made with %s, signed by itself or not at all',
    async (name) => {
      const passkey = makeTestPasskey(name);
      const { credentialId, publicKey, algorithm } = passkey;
      for (const format of ['none', 'packed']) {
        expect(await read(register(passkey, { format, counter: 3 }))).toEqual({
          ...{ kind: 'read', credentialId, publicKey, algorithm },
          ...{ counter: 3, synced: true, backedUp: true },
          ...{ challenge: expect.any(Buffer), transports: [] },
        });
      }
    },
  );

  it.each(['EdDSA', 'RS256 short', 'RS256 one bit short'] as const)(
    'refuses a kind of key that was not offered: %s',
    async (name) => {
      expect(await read(register(makeTestPasskey(name)))).toEqual(UNSUPPORTED);
    },
  );

  it.each(MISLABELLED)('refuses a %s key that calls itself %s', async (name, named) => {
    expect(await read(register(makeTestPasskey(name, { named })))).toEqual(UNSUPPORTED);
  });

  it.each(NEVER_USABLE)('refuses %s, which could never sign in', async (_what, parts) => {
    const publicKey = Buffer.from(isoCBOR.encode(new Map(parts)));
    expect(await read(register({ ...makeTestPasskey(), publicKey }))).toEqual(UNSUPPORTED);
  });

  it('refuses a key that is padded past what can be stored', async () => {
    const passkey = makeTestPasskey();
    const key = isoCBOR.decodeFirst<Map<number, number | Uint8Array<ArrayBuffer>>>(
      Uint8Array.from(passkey.publicKey),
    );
    for (const [length, kind] of [
      [3000, 'read'],
      [4096, 'refused'],
    ] as const) {
      const publicKey = Buffer.from(isoCBOR.encode(new Map([...key, [-70_000, bytes(length)]])));
      expect(await read(register({ ...passkey, publicKey }))).toMatchObject({ kind });
    }
  });

  it('keeps the ways to reach the device that it knows, each once', async () => {
    const answer = register(makeTestPasskey());
    const response = { ...answer.response, transports: ['internal', 'telepathy', 'internal'] };
    const parsed = NewPasskeyAnswerSchema.parse({ ...answer, response });
    expect(await read(parsed)).toMatchObject({ kind: 'read', transports: ['internal'] });
  });

  it('refuses another challenge', async () => {
    const answer = register(makeTestPasskey());
    expect(await read(answer, randomBytes(56))).toEqual({ kind: 'refused', reason: 'challenge' });
  });

  it.each<[string, Tweaks & Attested]>([
    ['the type of a sign-in', { clientData: { type: 'webauthn.get' } }],
    ['another origin', { clientData: { origin: 'https://evil.example.test' } }],
    ['a frame of another site', { clientData: { crossOrigin: true } }],
    ['a frame that names the page around it', { clientData: { topOrigin: SITE.origin } }],
    ['another host in the device data', { rpId: 'evil.example.test' }],
    ['no fingerprint, face or PIN', { verified: false }],
    ['an unknown format', { format: 'something-new' }],
  ])('refuses %s', async (_what, tweaks) => {
    const answer = register(makeTestPasskey(), tweaks);
    expect(await read(answer)).toEqual({ kind: 'refused', reason: 'invalid' });
  });

  it('refuses a self-signature by another key', async () => {
    const passkey = makeTestPasskey();
    const forged = { ...passkey, sign: makeTestPasskey().sign };
    expect(await read(register(forged, { format: 'packed' }))).toEqual({
      ...{ kind: 'refused', reason: 'invalid' },
    });
  });

  it('refuses an id that is not the one in the device data, and unreadable data', async () => {
    const answer = register(makeTestPasskey());
    const id = randomBytes(32).toString('base64url');
    const invalid = { kind: 'refused', reason: 'invalid' };
    expect(await read({ ...answer, id, rawId: id })).toEqual(invalid);
    const response = { ...answer.response, attestationObject: 'AAAA' };
    expect(await read({ ...answer, response })).toEqual(invalid);
  });

  it('refuses certificates of any format and fetches nothing that they name', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'));
    const invalid = { kind: 'refused', reason: 'invalid' };
    expect(await read(RECORDED, RECORDED_CHALLENGE)).toEqual(invalid);
    const formats = ['packed', 'apple', 'android-key', 'android-safetynet', 'fido-u2f', 'tpm'];
    for (const format of formats) {
      const certificates = [Uint8Array.from(randomBytes(64))];
      const answer = register(makeTestPasskey(), { format, certificates });
      expect(await read(answer)).toEqual(invalid);
    }
    expect(fetched).not.toHaveBeenCalled();
  });
});
