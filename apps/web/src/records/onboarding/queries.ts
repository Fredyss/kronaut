import { type Client, onboardingGet } from '@kronaut/sdk';
import { queryOptions } from '@tanstack/react-query';

export function onboardingKey(workspaceId: string) {
  return ['onboarding', workspaceId] as const;
}

export function onboardingQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: onboardingKey(workspaceId),
    queryFn: async () => (await onboardingGet({ client, path: { workspaceId } })).data,
  });
}
