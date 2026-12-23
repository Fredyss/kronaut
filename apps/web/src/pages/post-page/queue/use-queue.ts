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
import type { ApprovalRequest } from '../../../views/approvals/queries.ts';
import { decidedText, statusText } from './decided.tsx';
import { type Decided, decidedStatus } from './decisions.ts';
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
  const list = useQuery({ ...waitingPostsQuery(client, workspaceId, { brand }), enabled });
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

interface DecidedInput {
  readonly workspaceId: string;
  readonly post: Post;
  readonly queue: Queue;
  add(decided: Decided): void;
}

export function useDecided({ workspaceId, post, queue, add }: DecidedInput) {
  const { items = [], brand } = queue;
  const client = useApiClient();
  const queryClient = useQueryClient();
  const router = useRouter();
  const before = items.map((item) => item.id);
  return (decision: Decision, request: ApprovalRequest) => {
    const { id: postId, seriesId } = post;
    const last = { postId, decision, text: shortText(post), seriesId, request };
    const { pathname, state } = router.latestLocation;
    if (!pathname.endsWith(`/${post.id}`)) {
      add({ ...last, shownOn: null, allDone: false });
      const status = statusText(decidedStatus(last, undefined));
      toast([decidedText(last), status].filter((line) => line !== null).join(' '));
      return;
    }
    const { queryKey } = waitingPostsQuery(client, workspaceId, { brand });
    const list = queryClient.getQueryState(queryKey);
    const after = (list?.data?.items ?? []).map((item) => item.id);
    const whole = list?.status === 'success' && !list.isInvalidated && !list.data?.truncated;
    const alone = after.every((id) => id === post.id);
    const done = [...new Set([...(state.approvals?.done ?? []), post.id])];
    const next = nextWaiting({ before, after, current: post.id, done });
    const allDone = brand === undefined && whole && alone;
    add({ ...last, shownOn: next ?? post.id, allDone });
    void router.navigate({
      to: '/posts/$postId',
      params: { postId: next ?? post.id },
      state: { approvals: { done } },
      replace: next === null,
    });
  };
}
