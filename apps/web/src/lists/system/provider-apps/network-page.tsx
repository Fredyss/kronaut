import { SettingsCard, SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useApiClient } from '../../../base/api/client.ts';
import { meQuery } from '../../../base/api/me.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as systemText } from '../../../i18n/system.ts';
import { Muted, StatusRow } from '../status-badge.tsx';
import { ProviderGuide } from './guide.tsx';
import { type ProviderAppState, providerAppsQuery } from './queries.ts';
import { AppRepair, RemoveApp, ReplaceSecret } from './repair.tsx';
import { appBadge, connectable } from './status-badge.ts';

const route = getRouteApi('/app/settings/networks/$provider');
const TEXT_LINK = 'self-start underline underline-offset-4';

function NetworkApp({ app }: { readonly app: ProviderAppState }) {
  const name = providerUi(app.provider).name();
  return (
    <SettingsCard title={name}>
      <StatusRow title={systemText.system_network_status()} badges={[appBadge(app)]}>
        {connectable(app) ? (
          <Link to="/channels" className={TEXT_LINK}>
            {systemText.system_network_connect()}
          </Link>
        ) : null}
        {app.workspaceApps ? (
          <>
            <Muted>{systemText.system_provider_app_workspace_apps()}</Muted>
            <Link to="/settings/workspace-apps" className={TEXT_LINK}>
              {systemText.system_provider_app_own_apps()}
            </Link>
          </>
        ) : null}
      </StatusRow>
      <AppRepair app={app} />
      <ProviderGuide app={app} />
      <ReplaceSecret app={app} />
      <RemoveApp app={app} />
    </SettingsCard>
  );
}

function Network({
  workspaceId,
  provider,
}: {
  readonly workspaceId: string;
  readonly provider: string;
}) {
  const client = useApiClient();
  const apps = useQuery(providerAppsQuery(client, workspaceId));
  if (apps.data === undefined) return <LoadState failed={apps.isError} />;
  const app = apps.data.providers.find((entry) => entry.provider === provider);
  return app === undefined ? (
    <p className="text-muted-foreground text-sm">{systemText.system_network_unknown()}</p>
  ) : (
    <NetworkApp app={app} />
  );
}

export function NetworkSettingsPage() {
  const client = useApiClient();
  const { provider } = route.useParams();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage title={systemText.system_network_title()}>
      <Link to="/settings/networks" className={`${TEXT_LINK} text-sm`}>
        {systemText.system_network_back()}
      </Link>
      {workspace === undefined ? null : <Network workspaceId={workspace.id} provider={provider} />}
    </SettingsPage>
  );
}
