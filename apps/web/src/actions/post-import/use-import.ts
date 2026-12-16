import { postsImport, postsImportCheck } from '@kronaut/sdk';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { postsKey } from '../../records/posts/queries.ts';
import type { Prepared } from './prepare.ts';
import type { ImportRow } from './rows.ts';

export function checkedRows(prepared: Prepared | null): readonly ImportRow[] | null {
  if (prepared === null || prepared.problems.length > 0 || prepared.rows.length === 0) return null;
  return prepared.rows;
}

export function useImportCheck(workspaceId: string, prepared: Prepared | null, nonce: number) {
  const client = useApiClient();
  const rows = checkedRows(prepared);
  return useQuery({
    queryKey: ['post-import-check', workspaceId, nonce, rows],
    queryFn: async () => {
      const body = { rows: [...(rows ?? [])] };
      return (await postsImportCheck({ client, path: { workspaceId }, body })).data;
    },
    enabled: rows !== null,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useImportRun(workspaceId: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('create');
  return useMutation({
    mutationFn: async (rows: readonly ImportRow[]) => {
      const body = { rows: [...rows] };
      const request = { path: { workspaceId }, body };
      return (await key.send(request, (keyed) => postsImport({ client, ...keyed }))).data;
    },
    onError: (error) => {
      key.failed(error);
    },
    onSuccess: async () => {
      key.done();
      await queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) });
    },
  });
}
