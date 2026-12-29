import { buttonVariants } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { restorePauseQuery } from './queries.ts';

export function RestorePauseNotice({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const paused = useQuery(restorePauseQuery(client, workspaceId)).data;
  const agents = paused === undefined ? 0 : paused.agents + paused.standingApprovals;
  const count = agents + (paused?.webhooks ?? 0);
  if (count === 0) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 border-b bg-muted px-4 py-3 text-sm md:px-6"
    >
      <p className="min-w-0 flex-1">{m.restore_pause_notice({ count })}</p>
      <Link
        to={agents > 0 ? '/settings/api-keys' : '/settings/webhooks'}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        {m.restore_pause_review()}
      </Link>
    </div>
  );
}
