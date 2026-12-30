import { verifyRegistrationResponse } from '@simplewebauthn/server';
import {
  decodeAttestationObject,
  isoBase64URL,
  parseAuthenticatorData,
} from '@simplewebauthn/server/helpers';
import * as z from 'zod';
import { acceptedAlgorithms, algorithmOf } from './algorithms.ts';
import { ClientData, CredentialId } from './answer.ts';
import { attempted, type Expected, type Refused, signedChallenge } from './client-data.ts';
import { knownTransports } from './request.ts';

const ATTESTATION_MAX_LENGTH = 24_000;
const PUBLIC_KEY_MAX_BYTES = 4096;
const TRANSPORTS_MAX = 16;
const TRANSPORT_MAX_LENGTH = 32;

// A device may name a way to reach it that this list doesn't know yet, so those are left out and not refused.
export const NewPasskeyAnswerSchema = z.object({
  id: CredentialId,
  rawId: CredentialId,
  type: z.literal('public-key'),
  response: z.object({
    clientDataJSON: ClientData,
    attestationObject: z.base64url().min(1).max(ATTESTATION_MAX_LENGTH),
    transports: z.array(z.string().max(TRANSPORT_MAX_LENGTH)).max(TRANSPORTS_MAX).optional(),
  }),
});

export type NewPasskeyAnswer = z.output<typeof NewPasskeyAnswerSchema>;

export interface NewPasskey {
  readonly kind: 'read';
  readonly challenge: Buffer;
  readonly transports: readonly string[];
  readonly credentialId: Buffer;
  readonly publicKey: Buffer;
  readonly algorithm: number;
  readonly counter: number;
  readonly synced: boolean;
  readonly backedUp: boolean;
}

// A certificate can name an address to fetch a revocation list from, past packages/egress, so none reaches the library.
function offeredKey(attestationObject: string) {
  const decoded = decodeAttestationObject(isoBase64URL.toBuffer(attestationObject));
  const format = decoded.get('fmt');
  const selfSigned = format === 'packed' && decoded.get('attStmt').get('x5c') === undefined;
  if (format !== 'none' && !selfSigned) return null;
  return parseAuthenticatorData(decoded.get('authData')).credentialPublicKey ?? null;
}

export async function readNewPasskey(
  { id, rawId, type, response }: NewPasskeyAnswer,
  { site, challenge }: Expected,
): Promise<NewPasskey | Refused<'challenge' | 'unsupported' | 'invalid'>> {
  const signed = signedChallenge(response.clientDataJSON);
  if (signed === null) return { kind: 'refused', reason: 'invalid' };
  if (!challenge(signed)) return { kind: 'refused', reason: 'challenge' };
  const publicKey = attempted(() => offeredKey(response.attestationObject));
  if (publicKey === null || publicKey.length > PUBLIC_KEY_MAX_BYTES) {
    return { kind: 'refused', reason: 'invalid' };
  }
  const algorithm = attempted(() => algorithmOf(publicKey));
  if (algorithm === null) return { kind: 'refused', reason: 'unsupported' };
  const { clientDataJSON, attestationObject } = response;
  const result = await verifyRegistrationResponse({
    response: {
      ...{ id, rawId, type, clientExtensionResults: {} },
      response: { clientDataJSON, attestationObject },
    },
    expectedChallenge: signed.toString('base64url'),
    expectedOrigin: site.origin,
    expectedRPID: site.rpId,
    supportedAlgorithmIDs: [...acceptedAlgorithms()],
  }).catch(() => null);
  const info = result?.verified === true ? result.registrationInfo : null;
  if (info === null || info.credential.id !== id) return { kind: 'refused', reason: 'invalid' };
  return {
    ...{ kind: 'read', challenge: signed, transports: knownTransports(response.transports ?? []) },
    credentialId: Buffer.from(info.credential.id, 'base64url'),
    ...{ publicKey: Buffer.from(publicKey), algorithm },
    counter: info.credential.counter,
    synced: info.credentialDeviceType === 'multiDevice',
    backedUp: info.credentialBackedUp,
  };
}
