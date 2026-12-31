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
  // Whose they are: what one person typed is not for the next account under the page.
  readonly userId: string | undefined;
}

export type Way = 'passkey' | 'typed';

// Wrong codes can switch the app off while the window is open, so what the person picked holds only while it works.
export function wayOf({ passkey, typed }: ProofWays, picked: Way | null): Way {
  if (!passkey) return 'typed';
  return picked === 'typed' && typed !== 'none' ? 'typed' : 'passkey';
}

export function useProofWays(): ProofWays {
  const me = useQuery(meQuery(useApiClient())).data;
  const factor: SecondFactor | undefined = me?.secondFactor;
  const userId = me?.user.id;
  const passkey = (factor?.passkeys?.counting ?? 0) > 0;
  const setUp = (factor?.setupUntil ?? null) !== null;
  if (factor?.totp === 'on') return { passkey, setUp, userId, typed: 'code' };
  if (factor?.totp === 'off')
    return { passkey, setUp, userId, typed: passkey ? 'none' : 'app_off' };
  const typed = (factor?.state ?? 'none') === 'none' ? 'password' : 'none';
  return { passkey, setUp, userId, typed };
}
