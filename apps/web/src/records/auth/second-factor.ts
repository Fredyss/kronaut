import type { AuthReauthenticateData } from '@kronaut/sdk';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';

type SecondFactor = Me['secondFactor'];

export type Proof = NonNullable<AuthReauthenticateData['body']>;
export type PasskeyProof = Extract<Proof, { passkey: unknown }>;

// `passkey`: one that works here. `typed`: what the person can type instead, or why nothing they type is enough.
export interface ProofWays {
  readonly passkey: boolean;
  readonly typed: 'password' | 'code' | 'app_off' | 'none';
}

function useSecondFactor(): SecondFactor | undefined {
  const client = useApiClient();
  return useQuery(meQuery(client)).data?.secondFactor;
}

export function useTotpState(): SecondFactor['totp'] {
  return useSecondFactor()?.totp ?? 'none';
}

export function useProofWays(): ProofWays {
  const factor = useSecondFactor();
  const passkey = (factor?.passkeys?.counting ?? 0) > 0;
  if (factor?.totp === 'on') return { passkey, typed: 'code' };
  if (factor?.totp === 'off') return { passkey, typed: passkey ? 'none' : 'app_off' };
  return { passkey, typed: (factor?.state ?? 'none') === 'none' ? 'password' : 'none' };
}
