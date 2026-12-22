import { toast } from '@kronaut/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { m } from '../../../base/locale/i18n.ts';
import { docText } from '../../../records/posts/doc.ts';
import type { Post, PostSummary } from '../../../records/posts/queries.ts';
import { waitingPostsQuery } from '../../../records/posts/waiting.ts';
import type { Decision } from '../../../views/approvals/actions.ts';
import { decidedText } from './decided.tsx';
import { nextWaiting } from './next.ts';

const SHOWN_CHARS = 60;

export interface Queue {
  readonly items: readonly PostSummary[] | undefined;
  readonly failed: boolean;
  readonly truncated: boolean;
  readonly brand: string | undefined;
  setBrand(brand: string | undefined): void;
}

export function useQueue(workspaceId: string, enabled: boolean): Queue {
  const client = useApiClient();
  const [brand, setBrand] = useState<string | undefined>();
  const list = useQuery({ ...waitingPostsQuery(client, workspaceId, brand), enabled });
  return {
    items: list.data?.items,
    failed: list.isError,
    truncated: list.data?.truncated === true,
    brand,
    setBrand,
  };
}

function shortText(post: Post): string {
  const text = docText(post.items[0]?.doc).replace(/\s+/g, ' ').trim();
  if (text === '') return m.calendar_untitled();
  const segments = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)];
  if (segments.length <= SHOWN_CHARS) return text;
  const cut = segments.slice(0, SHOWN_CHARS).map(({ segment }) => segment);
  return `${cut.join('').trimEnd()}…`;
}

export function useDecided(workspaceId: string, post: Post, { items = [], brand }: Queue) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const router = useRouter();
  const before = items.map((item) => item.id);
  return (decision: Decision) => {
    const last = { postId: post.id, decision, text: shortText(post) };
    const { pathname, state } = router.latestLocation;
    if (!pathname.endsWith(`/${post.id}`)) {
      toast(decidedText(last));
      return;
    }
    const { queryKey } = waitingPostsQuery(client, workspaceId, brand);
    const after = (queryClient.getQueryData(queryKey)?.items ?? []).map((item) => item.id);
    const done = [...new Set([...(state.approvals?.done ?? []), post.id])];
    const next = nextWaiting({ before, after, current: post.id, done });
    void router.navigate({
      to: '/posts/$postId',
      params: { postId: next ?? post.id },
      state: { approvals: { last, done } },
      replace: next === null,
    });
  };
}
