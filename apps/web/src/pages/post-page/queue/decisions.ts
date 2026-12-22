import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { type Post, postQuery } from '../../../records/posts/queries.ts';
import type { Decision } from '../../../views/approvals/actions.ts';
import type { ApprovalRequest } from '../../../views/approvals/queries.ts';

export interface Decided {
  readonly postId: string;
  readonly decision: Decision;
  readonly text: string;
  readonly request: ApprovalRequest;
  readonly shownOn: string | null;
  readonly allDone: boolean;
  readonly scheduledHere?: boolean;
}

export type DecidedStatus = 'unscheduled' | 'waits' | 'scheduled' | null;

// The post can still be the copy from before the decision when its refresh failed; the answer to the decision wins.
export function decidedStatus(
  { decision, request }: Pick<Decided, 'decision' | 'request'>,
  post: Post | undefined,
): DecidedStatus {
  if (decision !== 'approve') return null;
  const approval = post?.approval ?? null;
  const old = approval?.requestId === request.id && approval.state === 'open';
  if (post === undefined || (old && request.state !== 'open')) {
    return request.state === 'open' ? 'waits' : 'unscheduled';
  }
  if (post.publishSummary === 'in_review') return 'waits';
  if (post.publishSummary === 'scheduled') return 'scheduled';
  return post.publishSummary === 'draft' && approval?.state !== 'rejected' ? 'unscheduled' : null;
}

export interface DecidedRow {
  readonly decided: Decided;
  readonly post: Post | undefined;
  readonly status: DecidedStatus;
}

export interface Decisions {
  readonly rows: readonly DecidedRow[];
  readonly landed: Decided | undefined;
  add(decided: Decided): void;
  scheduled(decided: Decided): void;
}

// Lives in memory, not in the history entry, so a reload or Back never announces an old decision again.
// An approved post without a time stays listed while this person works through the queue.
export function useDecisions(workspaceId: string, postId: string, canSchedule: boolean): Decisions {
  const client = useApiClient();
  const [all, setAll] = useState<readonly Decided[]>([]);
  const [page, setPage] = useState(postId);
  const posts = useQueries({
    queries: all.map((decided) => postQuery(client, workspaceId, decided.postId)),
  });
  const rows = all
    .map((decided, index) => {
      const post = posts[index]?.data;
      return { decided, post, status: decidedStatus(decided, post) };
    })
    .filter(
      ({ decided, status }) =>
        decided.shownOn === postId || (canSchedule && status === 'unscheduled'),
    );
  if (page !== postId) {
    setPage(postId);
    setAll(rows.map(({ decided }) => decided));
  }
  const front = (decided: Decided) =>
    setAll((current) => [decided, ...current.filter((row) => row.postId !== decided.postId)]);
  return {
    rows,
    landed: all.find(({ shownOn, scheduledHere }) => shownOn === postId && scheduledHere !== true),
    add: front,
    scheduled: (decided) => front({ ...decided, shownOn: postId, scheduledHere: true }),
  };
}
