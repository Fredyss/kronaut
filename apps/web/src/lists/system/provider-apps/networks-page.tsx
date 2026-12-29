import { SettingsCard, SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useApiClient } from '../../../base/api/client.ts';
import { meQuery } from '../../../base/api/me.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as systemText } from '../../../i18n/system.ts';
import { Muted, StatusBadge } from '../status-badge.tsx';
import { type ProviderAppState, providerAppsQuery } from './queries.ts';
import { appBadge } from './status-badge.ts';

function NetworkRow({ app }: { readonly app: ProviderAppState }) {
  const badge = appBadge(app);
  return (
    <li>
      <Link
        to="/settings/networks/$provider"
        params={{ provider: app.provider }}
        className="flex items-center gap-3 px-6 py-4 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ProviderIcon provider={app.provider} className="size-5" />
        <span className="flex-1 font-medium">{providerUi(app.provider).name()}</span>
        <StatusBadge tone={badge.tone}>{badge.text}</StatusBadge>
        <span className="text-muted-foreground underline underline-offset-4">
          {systemText.system_networks_open_guide()}
        </span>
      </Link>
    </li>
  );
}

function OtherNetworks() {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <Muted>{systemText.system_networks_others()}</Muted>
      <Link to="/settings/workspace-apps" className="self-start underline underline-offset-4">
        {systemText.system_provider_app_own_apps()}
      </Link>
    </div>
  );
}

function Networks({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const apps = useQuery(providerAppsQuery(client, workspaceId));
  if (apps.data === undefined) return <LoadState failed={apps.isError} />;
  const { providers } = apps.data;
  return (
    <SettingsCard title={systemText.system_provider_apps_title()} footer={<OtherNetworks />}>
      {providers.length === 0 ? (
        <p className="px-6 py-4 text-muted-foreground text-sm">
          {systemText.system_provider_apps_empty()}
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {providers.map((app) => (
            <NetworkRow key={app.provider} app={app} />
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}

export function NetworksSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage
      title={systemText.system_networks_title()}
      intro={systemText.system_networks_intro()}
    >
      {workspace === undefined ? null : <Networks workspaceId={workspace.id} />}
    </SettingsPage>
  );
}
