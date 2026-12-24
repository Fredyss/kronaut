import { Button, SettingsCard, SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { needsReauth } from '../../base/api/errors.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m as settingsText } from '../../i18n/settings.ts';
import { Confirmed } from '../../records/auth/confirmed.tsx';
import { DeleteWorkspace } from './delete-workspace.tsx';
import { ExportRow } from './export-row.tsx';
import { isBeingMade, workspaceExportsQuery } from './exports.ts';
import { useMakeExport } from './writes.ts';

function Explanation() {
  return (
    <div className="flex flex-col gap-2 px-6 py-4 text-sm">
      <p>{settingsText.settings_workspace_data_contents()}</p>
      <p>{settingsText.settings_workspace_data_personal()}</p>
      <p className="text-muted-foreground">{settingsText.settings_workspace_data_rules()}</p>
    </div>
  );
}

function Exports({ workspace }: { readonly workspace: Me['workspaces'][number] }) {
  const workspaceId = workspace.id;
  const client = useApiClient();
  const exports = useQuery(workspaceExportsQuery(client, workspaceId));
  const make = useMakeExport(workspaceId);
  const asking = needsReauth(make.error);
  const items = exports.data ?? [];
  const busy = make.isPending || items.some(isBeingMade);
  const start = () => make.mutate();
  const failure = asking || make.failure?.class === 'reauth' ? null : make.failure;
  return (
    <>
      <SettingsCard
        title={settingsText.settings_workspace_data_export()}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" disabled={busy || exports.data === undefined} onClick={start}>
              {settingsText.settings_workspace_data_make()}
            </Button>
          </div>
        }
      >
        <Explanation />
        {failure === null ? null : (
          <p role="alert" className="px-6 py-3 text-destructive text-sm">
            {failure.text}
          </p>
        )}
      </SettingsCard>
      {exports.data === undefined ? <LoadState failed={exports.isError} /> : null}
      {items.length === 0 ? null : (
        <SettingsCard title={settingsText.settings_workspace_data_list()}>
          <ul className="flex flex-col divide-y" aria-live="polite">
            {items.map((item, index) => (
              <ExportRow
                key={item.id}
                workspaceId={workspaceId}
                item={item}
                onRetry={index === 0 && !busy ? start : null}
              />
            ))}
          </ul>
        </SettingsCard>
      )}
      <DeleteWorkspace
        workspace={workspace}
        onExport={busy || exports.data === undefined ? null : start}
      />
      {asking ? (
        <Confirmed
          body={settingsText.settings_workspace_data_password()}
          onConfirmed={start}
          onClose={() => make.reset()}
        />
      ) : null}
    </>
  );
}

export function WorkspaceDataSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage
      title={settingsText.settings_workspace_data_title()}
      intro={settingsText.settings_workspace_data_intro()}
    >
      {workspace === undefined ? null : (
        <div tabIndex={-1} className="flex flex-col gap-6 outline-none">
          {workspace.role === 'owner' ? (
            <Exports key={workspace.id} workspace={workspace} />
          ) : (
            <p className="text-muted-foreground text-sm">
              {settingsText.settings_workspace_data_owners_only()}
            </p>
          )}
        </div>
      )}
    </SettingsPage>
  );
}
