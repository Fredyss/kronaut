import type { AuthPasskeyAddData, AuthPasskeyOptionsResponse } from '@kronaut/sdk';
import {
  type PublicKeyCredentialRequestOptionsJSON,
  startAuthentication,
  startRegistration,
  WebAuthnAbortService,
} from '@simplewebauthn/browser';
import type { PasskeyProof } from './second-factor.ts';

// Only the fields that Kronaut checks are sent; browsers add others.
export async function askForPasskey(
  optionsJSON: PublicKeyCredentialRequestOptionsJSON,
): Promise<PasskeyProof['passkey']> {
  const { id, rawId, type, response } = await startAuthentication({ optionsJSON });
  const { clientDataJSON, authenticatorData, signature, userHandle } = response;
  const signed = { clientDataJSON, authenticatorData, signature };
  return {
    ...{ id, rawId, type },
    response: userHandle === undefined ? signed : { ...signed, userHandle },
  };
}

export async function makePasskey(
  optionsJSON: AuthPasskeyOptionsResponse['options'],
): Promise<NonNullable<AuthPasskeyAddData['body']>['passkey']> {
  const { id, rawId, type, response } = await startRegistration({ optionsJSON });
  const { clientDataJSON, attestationObject, transports } = response;
  const made = { clientDataJSON, attestationObject };
  return {
    ...{ id, rawId, type },
    response: transports === undefined ? made : { ...made, transports },
  };
}

export function closeWindow(): void {
  WebAuthnAbortService.cancelCeremony();
}
