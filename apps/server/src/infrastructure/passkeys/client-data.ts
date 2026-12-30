import { decodeClientDataJSON } from '@simplewebauthn/server/helpers';
import type { PasskeySite } from './site.ts';

export interface Expected {
  readonly site: PasskeySite;
  readonly challenge: (signed: Buffer) => boolean;
}

export interface Refused<Reason extends string> {
  readonly kind: 'refused';
  readonly reason: Reason;
}

export function attempted<T>(read: () => T): T | null {
  try {
    return read();
  } catch {
    return null;
  }
}

// The library lets an answer from inside another site's frame pass when the browser doesn't name that site.
export function signedChallenge(clientDataJSON: string): Buffer | null {
  const data = attempted(() => decodeClientDataJSON(clientDataJSON));
  if (typeof data?.challenge !== 'string') return null;
  if (data.crossOrigin === true || data.topOrigin !== undefined) return null;
  return Buffer.from(data.challenge, 'base64url');
}
