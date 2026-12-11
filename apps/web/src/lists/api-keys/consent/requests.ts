import {
  type AgentAuthConsentData,
  type AgentAuthRequestResponse,
  agentAuthConsent,
  agentAuthRequest,
  type Client,
} from '@kronaut/sdk';
import { queryOptions, useMutation } from '@tanstack/react-query';
import { useApiClient } from '../../../base/api/client.ts';
import { detailCodes, errorStatus } from '../../../base/api/errors.ts';
import { leaveTo } from './leave.ts';
import type { AuthorizeRequest } from './search.ts';

export type ConsentRequest = AgentAuthRequestResponse;
export type ConsentBody = AgentAuthConsentData['body'];

export type Problem =
  | 'unknown_client'
  | 'client_document'
  | 'redirect'
  | 'resource'
  | 'missing'
  | 'forbidden'
  | 'failed';

const DETAIL_PROBLEMS: Readonly<Record<string, Problem>> = {
  unknown_client: 'unknown_client',
  client_document_failed: 'client_document',
  redirect_mismatch: 'redirect',
  foreign_resource: 'resource',
};

// The server decides which requests have no safe way back to the app; the page only names its answer.
export function problemOf(error: unknown): Problem | null {
  const status = errorStatus(error);
  if (status === 403 || status === 404) return 'forbidden';
  const known = detailCodes(error).find((code) => Object.hasOwn(DETAIL_PROBLEMS, code));
  return known === undefined ? null : (DETAIL_PROBLEMS[known] ?? null);
}

export function consentRequestQuery(client: Client, request: AuthorizeRequest) {
  return queryOptions({
    queryKey: ['agent-consent', request.workspaceId, request.query] as const,
    queryFn: async () =>
      (
        await agentAuthRequest({
          client,
          path: { workspaceId: request.workspaceId },
          query: request.query,
        })
      ).data,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
  });
}

export function useAllow(workspaceId: string) {
  const client = useApiClient();
  return useMutation({
    mutationFn: async (body: ConsentBody) =>
      (await agentAuthConsent({ client, path: { workspaceId }, body })).data.redirectUrl,
    onSuccess: (url) => leaveTo(url),
  });
}
