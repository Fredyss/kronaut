import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { CountBadge } from '../../base/ui/count-badge.tsx';
import { summaryQuery } from './queries.ts';

export function AudienceBadge({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const count = useQuery({ ...summaryQuery(client, workspaceId), select: (data) => data.new }).data;
  if (count === undefined || count <= 0) return null;
  return (
    <>
      <span className="absolute -top-1.5 -right-1.5">
        <CountBadge count={count} />
      </span>
      <span className="sr-only">{m.audience_badge({ count })}</span>
    </>
  );
}
