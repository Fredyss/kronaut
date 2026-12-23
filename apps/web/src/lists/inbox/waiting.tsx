import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../i18n/inbox.ts';
import { waitingPostsQuery } from '../../records/posts/waiting.ts';
import type { InboxSearch } from './search.ts';

interface WaitingPostsProps {
  readonly workspaceId: string;
  readonly filter: InboxSearch;
}

export function WaitingPosts({ workspaceId, filter }: WaitingPostsProps) {
  const client = useApiClient();
  const { items = [], truncated } =
    useQuery(waitingPostsQuery(client, workspaceId, filter)).data ?? {};
  const [first] = items;
  if (first === undefined) return null;
  const count = { count: items.length };
  return (
    <Link
      to="/posts/$postId"
      params={{ postId: first.id }}
      className="flex items-center gap-3 rounded-xl bg-secondary px-4 py-3.5 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-waiting" />
      <span className="min-w-0 flex-1 font-medium">
        {truncated ? m.inbox_waiting_more(count) : m.inbox_waiting(count)}
      </span>
      <span className="shrink-0 underline underline-offset-4">{m.inbox_waiting_open()}</span>
    </Link>
  );
}
