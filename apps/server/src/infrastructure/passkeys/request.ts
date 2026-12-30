import { generateAuthenticationOptions } from '@simplewebauthn/server';
import * as z from 'zod';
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

export const OwnPasskeyRequestSchema = PasskeyRequestSchema.extend({
  allowCredentials: z.array(
    z.object({
      type: z.literal('public-key'),
      id: z.string(),
      transports: z.array(TransportSchema),
    }),
  ),
});

export type OwnPasskeyRequest = z.output<typeof OwnPasskeyRequestSchema>;

interface OwnPasskey {
  readonly credential_id: Buffer;
  readonly transports: readonly string[];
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
  const allowCredentials = own.map(({ credential_id: id, transports }) => ({
    type: 'public-key' as const,
    id: id.toString('base64url'),
    transports: transports.flatMap((one) => TransportSchema.safeParse(one).data ?? []),
  }));
  return { ...(await requestOptions(site, challenge)), allowCredentials };
}
