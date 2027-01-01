import { SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { clearingQuery } from './clearing.ts';
import { ClearingCard } from './clearing-card.tsx';
import { FilesCard } from './files-card.tsx';
import { HeldCard } from './held-card.tsx';
import { RestoredCard } from './restored-card.tsx';

function Storage({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const {
    data: clearing,
    isError,
    isFetching,
    isPaused,
    refetch,
  } = useQuery(clearingQuery(client, workspaceId));
  if (clearing === undefined) return <LoadState failed={isError} />;
  return (
    <div tabIndex={-1} className="flex flex-col gap-6 outline-none">
      {clearing.needsConfirmation ? <RestoredCard workspaceId={workspaceId} /> : null}
      <FilesCard clearing={clearing} />
      <ClearingCard
        workspaceId={workspaceId}
        clearing={clearing}
        numbers={isFetching ? 'reading' : isError || isPaused ? 'unread' : 'read'}
        onAsk={() => void refetch()}
      />
      <HeldCard held={clearing.held} />
    </div>
  );
}

export function StorageSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage title={workspaceText.storage_title()} intro={workspaceText.storage_intro()}>
      {workspace === undefined ? null : isManager(workspace.role) ? (
        <Storage key={workspace.id} workspaceId={workspace.id} />
      ) : (
        <p className="text-muted-foreground text-sm">{workspaceText.storage_managers_only()}</p>
      )}
    </SettingsPage>
  );
}
