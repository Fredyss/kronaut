import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import * as z from 'zod';
import { algorithmOf } from './algorithms.ts';
import { attempted, type Expected, type Refused, signedChallenge } from './client-data.ts';

const CREDENTIAL_ID_MAX_LENGTH = 1364;
const DATA_MAX_LENGTH = 4096;
const SIGNATURE_MAX_LENGTH = 8192;
const USER_HANDLE_MAX_LENGTH = 88;

export const CredentialId = z.base64url().min(1).max(CREDENTIAL_ID_MAX_LENGTH);

export const ClientData = z.base64url().min(1).max(DATA_MAX_LENGTH);

export const PasskeyAnswerSchema = z.object({
  id: CredentialId,
  rawId: CredentialId,
  type: z.literal('public-key'),
  response: z.object({
    clientDataJSON: ClientData,
    authenticatorData: z.base64url().min(1).max(DATA_MAX_LENGTH),
    signature: z.base64url().min(1).max(SIGNATURE_MAX_LENGTH),
    userHandle: z.base64url().max(USER_HANDLE_MAX_LENGTH).optional(),
  }),
});

export type PasskeyAnswer = z.output<typeof PasskeyAnswerSchema>;

interface StoredKey {
  readonly publicKey: Uint8Array;
}

export interface ReadAnswer<K extends StoredKey> {
  readonly kind: 'read';
  readonly key: K;
  readonly credentialId: Buffer;
  readonly challenge: Buffer;
  readonly userHandle: Buffer | null;
  readonly counter: number;
  readonly synced: boolean;
  readonly backedUp: boolean;
}

interface ExpectedAnswer<K extends StoredKey> extends Expected {
  readonly find: (credentialId: Buffer) => Promise<K | null>;
}

// The library judges the counter against zero, which every answer passes: the stored one is judged under a lock later.
async function verified(
  { id, rawId, type, response }: PasskeyAnswer,
  { site }: Expected,
  { signed, publicKey }: { readonly signed: Buffer; readonly publicKey: Uint8Array },
) {
  const { clientDataJSON, authenticatorData, signature } = response;
  const result = await verifyAuthenticationResponse({
    response: {
      ...{ id, rawId, type, clientExtensionResults: {} },
      response: { clientDataJSON, authenticatorData, signature },
    },
    expectedChallenge: signed.toString('base64url'),
    expectedOrigin: site.origin,
    expectedRPID: site.rpId,
    credential: { id, publicKey: Uint8Array.from(publicKey), counter: 0 },
  }).catch(() => null);
  return result?.verified === true ? result.authenticationInfo : null;
}

export async function readAnswer<K extends StoredKey>(
  answer: PasskeyAnswer,
  expected: ExpectedAnswer<K>,
): Promise<ReadAnswer<K> | Refused<'challenge' | 'unknown' | 'invalid'>> {
  const signed = signedChallenge(answer.response.clientDataJSON);
  if (signed === null) return { kind: 'refused', reason: 'invalid' };
  if (!expected.challenge(signed)) return { kind: 'refused', reason: 'challenge' };
  const credentialId = Buffer.from(answer.id, 'base64url');
  const key = await expected.find(credentialId);
  if (key === null) return { kind: 'refused', reason: 'unknown' };
  const { publicKey } = key;
  const usable = attempted(() => algorithmOf(publicKey)) !== null;
  const info = usable ? await verified(answer, expected, { signed, publicKey }) : null;
  if (info === null) return { kind: 'refused', reason: 'invalid' };
  const { userHandle } = answer.response;
  return {
    kind: 'read',
    ...{ key, credentialId, challenge: signed },
    userHandle: userHandle === undefined ? null : Buffer.from(userHandle, 'base64url'),
    counter: info.newCounter,
    synced: info.credentialDeviceType === 'multiDevice',
    backedUp: info.credentialBackedUp,
  };
}
