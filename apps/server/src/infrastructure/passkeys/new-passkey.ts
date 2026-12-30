import { verifyRegistrationResponse } from '@simplewebauthn/server';
import {
  decodeAttestationObject,
  isoBase64URL,
  parseAuthenticatorData,
} from '@simplewebauthn/server/helpers';
import { acceptedAlgorithms, algorithmOf } from './algorithms.ts';
import { attempted, type Expected, type Refused, signedChallenge } from './client-data.ts';

export interface NewPasskeyAnswer {
  readonly id: string;
  readonly rawId: string;
  readonly type: 'public-key';
  readonly response: { readonly clientDataJSON: string; readonly attestationObject: string };
}

export interface NewPasskey {
  readonly kind: 'read';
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
  if (publicKey === null) return { kind: 'refused', reason: 'invalid' };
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
    kind: 'read',
    credentialId: Buffer.from(info.credential.id, 'base64url'),
    ...{ publicKey: Buffer.from(publicKey), algorithm },
    counter: info.credential.counter,
    synced: info.credentialDeviceType === 'multiDevice',
    backedUp: info.credentialBackedUp,
  };
}
