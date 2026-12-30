import { generateAuthenticationOptions } from '@simplewebauthn/server';
import * as z from 'zod';
import { acceptedAlgorithms } from './algorithms.ts';
import type { PasskeySite } from './site.ts';

const PROMPT_MS = 5 * 60 * 1000;

export const PasskeyRequestSchema = z.object({
  challenge: z.string(),
  rpId: z.string(),
  timeout: z.int(),
  userVerification: z.literal('required'),
});

export type PasskeyRequest = z.output<typeof PasskeyRequestSchema>;

const TransportSchema = z.enum(['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb']);

const OwnPasskeysSchema = z.array(
  z.object({
    type: z.literal('public-key'),
    id: z.string(),
    transports: z.array(TransportSchema),
  }),
);

export const OwnPasskeyRequestSchema = PasskeyRequestSchema.extend({
  allowCredentials: OwnPasskeysSchema,
});

export type OwnPasskeyRequest = z.output<typeof OwnPasskeyRequestSchema>;

interface OwnPasskey {
  readonly credential_id: Buffer;
  readonly transports: readonly string[];
}

export function knownTransports(given: readonly string[]) {
  return [...new Set(given.flatMap((one) => TransportSchema.safeParse(one).data ?? []))];
}

function listed(own: readonly OwnPasskey[]): z.output<typeof OwnPasskeysSchema> {
  return own.map(({ credential_id: id, transports }) => ({
    type: 'public-key',
    id: id.toString('base64url'),
    transports: knownTransports(transports),
  }));
}

export async function requestOptions(
  { rpId }: PasskeySite,
  challenge: Uint8Array,
): Promise<PasskeyRequest> {
  const wanted = { rpID: rpId, userVerification: 'required', timeout: PROMPT_MS } as const;
  const options = await generateAuthenticationOptions({
    ...wanted,
    challenge: Uint8Array.from(challenge),
  });
  return { challenge: options.challenge, rpId, timeout: PROMPT_MS, userVerification: 'required' };
}

export async function ownRequestOptions(
  site: PasskeySite,
  challenge: Uint8Array,
  own: readonly OwnPasskey[],
): Promise<OwnPasskeyRequest> {
  return { ...(await requestOptions(site, challenge)), allowCredentials: listed(own) };
}

export const NewPasskeyRequestSchema = z.object({
  challenge: z.string(),
  rp: z.object({ id: z.string(), name: z.string() }),
  user: z.object({ id: z.string(), name: z.string(), displayName: z.string() }),
  pubKeyCredParams: z.array(z.object({ type: z.literal('public-key'), alg: z.int() })),
  timeout: z.int(),
  excludeCredentials: OwnPasskeysSchema,
  authenticatorSelection: z.object({
    residentKey: z.literal('required'),
    requireResidentKey: z.literal(true),
    userVerification: z.literal('required'),
  }),
  attestation: z.literal('none'),
});

// The device keeps the user handle and shows the name beside the passkey.
export function creationOptions(
  { rpId }: PasskeySite,
  challenge: Uint8Array,
  {
    handle,
    name,
    own,
  }: { readonly handle: Buffer; readonly name: string; readonly own: readonly OwnPasskey[] },
): z.output<typeof NewPasskeyRequestSchema> {
  return {
    challenge: Buffer.from(challenge).toString('base64url'),
    rp: { id: rpId, name: 'Kronaut' },
    user: { id: handle.toString('base64url'), name, displayName: name },
    pubKeyCredParams: acceptedAlgorithms().map((alg) => ({ type: 'public-key', alg })),
    timeout: PROMPT_MS,
    excludeCredentials: listed(own),
    authenticatorSelection: {
      ...{ residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    },
    attestation: 'none',
  };
}
