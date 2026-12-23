import type { AuthReauthenticateData } from '@kronaut/sdk';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';

export type Proof = NonNullable<AuthReauthenticateData['body']>;

export function useTotpState(): Me['secondFactor']['totp'] {
  const client = useApiClient();
  const { data } = useQuery(meQuery(client));
  return data?.secondFactor?.totp ?? 'none';
}
