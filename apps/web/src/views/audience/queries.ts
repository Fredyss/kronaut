import {
  type AudienceListResponse,
  type AudienceSummaryResponse,
  audienceList,
  audienceSummary,
  type Client,
} from '@kronaut/sdk';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import type { AudienceSearch } from './search.ts';

export type AudienceComment = AudienceListResponse['items'][number];
export type AudiencePost = AudienceListResponse['posts'][number];
export type AudienceChannel = AudienceSummaryResponse['channels'][number];

const REFRESH_MS = 60_000;

export interface AudienceFilter extends AudienceSearch {
  readonly post?: string;
}

export function audienceKey(workspaceId: string) {
  return ['audience', workspaceId] as const;
}

function summaryKey(workspaceId: string) {
  return [...audienceKey(workspaceId), 'summary'] as const;
}

export function listKey(workspaceId: string) {
  return [...audienceKey(workspaceId), 'list'] as const;
}

export function summaryQuery(client: Client, workspaceId: string) {
  return queryOptions({
    queryKey: summaryKey(workspaceId),
    queryFn: async () => (await audienceSummary({ client, path: { workspaceId } })).data,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
  });
}

export function listQuery(client: Client, workspaceId: string, filter: AudienceFilter) {
  return infiniteQueryOptions({
    queryKey: [...listKey(workspaceId), filter],
    queryFn: async ({ pageParam }) => {
      const query = { ...filter, ...(pageParam === null ? {} : { cursor: pageParam }) };
      return (await audienceList({ client, path: { workspaceId }, query })).data;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    refetchInterval: REFRESH_MS,
  });
}

interface Loaded {
  readonly comments: readonly AudienceComment[];
  readonly posts: ReadonlyMap<string, AudiencePost>;
}

// A comment that moved between two pages while they loaded is shown once, as the later page has it.
export function joined(pages: readonly AudienceListResponse[]): Loaded {
  const all = pages.flatMap(({ items }) => items);
  const last = new Map(all.map(({ id }, index) => [id, index]));
  return {
    comments: all.filter(({ id }, index) => last.get(id) === index),
    posts: new Map(pages.flatMap(({ posts }) => posts).map((post) => [post.destinationId, post])),
  };
}
