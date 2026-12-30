import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { type PasskeyAnswer, PasskeyAnswerSchema, readAnswer } from './answer.ts';
import {
  answerWith,
  MISLABELLED,
  makeTestPasskey,
  type TestPasskey,
  type Tweaks,
} from './testing.ts';

const SITE = { rpId: 'kronaut.example.test', origin: 'https://kronaut.example.test' };
const CHALLENGE = randomBytes(56);
const HANDLE = randomBytes(16);
const passkey = makeTestPasskey('ES256');

function read(answer: PasskeyAnswer, stored: TestPasskey | null = passkey) {
  return readAnswer(answer, {
    site: SITE,
    challenge: (signed) => signed.equals(CHALLENGE),
    find: async (id) => (stored?.credentialId.equals(id) === true ? stored : null),
  });
}

function answer(tweaks: Tweaks = {}, by: TestPasskey = passkey): PasskeyAnswer {
  return answerWith(by, { site: SITE, challenge: CHALLENGE, userHandle: HANDLE }, tweaks);
}

describe('reading what a passkey answers (AUTH-07)', () => {
  it.each(['ML-DSA-87', 'ML-DSA-65', 'ML-DSA-44', 'ES384', 'RS256', 'ES256'] as const)(
    'takes a right answer signed with %s',
    async (algorithm) => {
      const made = makeTestPasskey(algorithm);
      const sent = answer({ counter: 7 }, made);
      expect(PasskeyAnswerSchema.safeParse(sent).success).toBe(true);
      expect(await read(sent, made)).toEqual({
        kind: 'read',
        key: made,
        credentialId: made.credentialId,
        challenge: CHALLENGE,
        userHandle: HANDLE,
        ...{ counter: 7, synced: true, backedUp: true },
      });
    },
  );

  it('tells a passkey that can sync from one that is synced, and a missing user handle', async () => {
    const asked = { site: SITE, challenge: CHALLENGE, userHandle: null };
    expect(await read(answerWith(passkey, asked, { backedUp: false }))).toMatchObject({
      ...{ kind: 'read', userHandle: null, synced: true, backedUp: false },
    });
    const bound = makeTestPasskey('ES256', { synced: false });
    expect(await read(answer({}, bound), bound)).toMatchObject({ synced: false, backedUp: false });
  });

  it.each<[string, Tweaks]>([
    ['the type of a registration', { clientData: { type: 'webauthn.create' } }],
    ['the type of a payment', { clientData: { type: 'payment.get' } }],
    ['another origin', { clientData: { origin: 'https://evil.example.test' } }],
    ['plain HTTP', { clientData: { origin: 'http://kronaut.example.test' } }],
    ['a frame of another site', { clientData: { crossOrigin: true } }],
    ['a frame that names the page around it', { clientData: { topOrigin: SITE.origin } }],
    ['another host in the device data', { rpId: 'evil.example.test' }],
    ['no touch', { present: false }],
    ['no fingerprint, face or PIN', { verified: false }],
    ['a device that says synced but not able to', { synced: false, backedUp: true }],
  ])('refuses %s', async (_what, tweaks) => {
    expect(await read(answer(tweaks))).toEqual({ kind: 'refused', reason: 'invalid' });
  });

  it('refuses another challenge before it looks for the key', async () => {
    const asked = { site: SITE, challenge: randomBytes(56), userHandle: HANDLE };
    expect(await read(answerWith(passkey, asked), null)).toEqual({
      ...{ kind: 'refused', reason: 'challenge' },
    });
  });

  it('refuses a passkey that nobody has', async () => {
    expect(await read(answer(), null)).toEqual({ kind: 'refused', reason: 'unknown' });
  });

  it('refuses the signature of another key and a changed one', async () => {
    const other = { ...makeTestPasskey('ES256'), credentialId: passkey.credentialId };
    expect(await read(answer({}, other))).toEqual({ kind: 'refused', reason: 'invalid' });
    const sent = answer({ counter: 1 });
    const { authenticatorData } = answer({ counter: 2 }).response;
    const changed = { ...sent, response: { ...sent.response, authenticatorData } };
    expect(await read(changed)).toEqual({ kind: 'refused', reason: 'invalid' });
  });

  it.each(MISLABELLED)('refuses a stored %s key that calls itself %s', async (name, named) => {
    const made = makeTestPasskey(name, { named });
    expect(await read(answer({}, made), made)).toEqual({ kind: 'refused', reason: 'invalid' });
  });

  it.each(['RS256 short', 'RS256 one bit short', 'EdDSA'] as const)(
    'refuses a stored key of a kind that is not accepted: %s',
    async (algorithm) => {
      const made = makeTestPasskey(algorithm);
      expect(await read(answer({}, made), made)).toEqual({ kind: 'refused', reason: 'invalid' });
    },
  );

  it.each([
    ['nothing readable', 'bm90IGpzb24'],
    ['a list', Buffer.from('[]').toString('base64url')],
    ['null', Buffer.from('null').toString('base64url')],
    ['no challenge', Buffer.from('{"type":"webauthn.get"}').toString('base64url')],
  ])('refuses client data with %s, and never throws', async (_what, clientDataJSON) => {
    const sent = answer();
    const broken = { ...sent, response: { ...sent.response, clientDataJSON } };
    expect(await read(broken)).toEqual({ kind: 'refused', reason: 'invalid' });
  });

  it('refuses device data and a stored key that nobody can read', async () => {
    const sent = answer();
    const response = { ...sent.response, authenticatorData: 'AAAA' };
    expect(await read({ ...sent, response })).toEqual({ kind: 'refused', reason: 'invalid' });
    const broken = { ...passkey, publicKey: Buffer.from('ff', 'hex') };
    expect(await read(sent, broken)).toEqual({ kind: 'refused', reason: 'invalid' });
  });
});
