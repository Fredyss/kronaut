import { SettingsCard } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Fragment, type ReactNode } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { m } from '../../../base/locale/i18n.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import { m as settingsText } from '../../../i18n/settings.ts';
import { Muted, StatusRow, type Tone } from '../status-badge.tsx';
import { ProviderGuide } from './guide.tsx';
import { type ProviderAppState, providerAppsQuery } from './queries.ts';

const STATUSES: Readonly<Record<ProviderAppState['instanceApp'], { tone: Tone; text(): string }>> =
  {
    active: { tone: 'ok', text: () => settingsText.system_provider_app_active() },
    misconfigured: { tone: 'bad', text: () => settingsText.system_provider_app_misconfigured() },
    disabled: { tone: 'warn', text: () => settingsText.system_provider_app_disabled() },
    none: { tone: 'neutral', text: () => settingsText.system_provider_app_none() },
  };

function ProviderAppRow({ app }: { readonly app: ProviderAppState }) {
  const status = STATUSES[app.instanceApp];
  return (
    <StatusRow
      title={providerUi(app.provider).name()}
      badges={[{ tone: status.tone, text: status.text() }]}
    >
      {app.workspaceApps ? (
        <>
          <Muted>{settingsText.system_provider_app_workspace_apps()}</Muted>
          <Link to="/settings/workspace-apps" className="underline underline-offset-4">
            {settingsText.system_provider_app_own_apps()}
          </Link>
        </>
      ) : null}
    </StatusRow>
  );
}

function Note({ children }: { readonly children: ReactNode }) {
  return <p className="px-6 py-4 text-muted-foreground text-sm">{children}</p>;
}

function ProviderAppRows({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const apps = useQuery(providerAppsQuery(client, workspaceId));
  if (apps.data === undefined) {
    return apps.isError ? (
      <p role="alert" className="px-6 py-4 text-destructive text-sm">
        {m.error_generic()}
      </p>
    ) : (
      <Note>{m.loading()}</Note>
    );
  }
  const { providers } = apps.data;
  if (providers.length === 0) return <Note>{settingsText.system_provider_apps_empty()}</Note>;
  return providers.map((app) => (
    <Fragment key={app.provider}>
      <ProviderAppRow app={app} />
      <ProviderGuide app={app} />
    </Fragment>
  ));
}

export function ProviderAppsCard({ workspaceId }: { readonly workspaceId: string }): ReactNode {
  return (
    <SettingsCard title={settingsText.system_provider_apps_title()}>
      <ProviderAppRows workspaceId={workspaceId} />
    </SettingsCard>
  );
}
