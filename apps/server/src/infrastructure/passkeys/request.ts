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
