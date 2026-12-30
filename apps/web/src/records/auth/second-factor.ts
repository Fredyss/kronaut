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
  // This session may set up a new second factor, because a recovery code or a setup link opened it.
  readonly setUp: boolean;
}

export type Way = 'passkey' | 'typed';

// Wrong codes can switch the app off while the window is open, so what the person picked holds only while it works.
export function wayOf({ passkey, typed }: ProofWays, picked: Way | null): Way {
  if (!passkey) return 'typed';
  return picked === 'typed' && typed !== 'none' ? 'typed' : 'passkey';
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
  const setUp = (factor?.setupUntil ?? null) !== null;
  if (factor?.totp === 'on') return { passkey, setUp, typed: 'code' };
  if (factor?.totp === 'off') return { passkey, setUp, typed: passkey ? 'none' : 'app_off' };
  return { passkey, setUp, typed: (factor?.state ?? 'none') === 'none' ? 'password' : 'none' };
}
