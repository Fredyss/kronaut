import { SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as systemText } from '../../i18n/system.ts';
import { ApiVersionsCard } from './api-versions-card.tsx';
import { BrokerCard } from './broker-card.tsx';
import { CronCard } from './cron-card.tsx';
import { FilesCard } from './files-card.tsx';
import { IncidentsCard } from './incidents-card.tsx';
import { SloCard } from './slo-card.tsx';
import { systemStatusQuery } from './status.ts';

function SystemStatusCards({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const status = useQuery(systemStatusQuery(client, workspaceId));
  if (status.data === undefined) {
    return status.isError ? (
      <p role="alert" className="text-destructive text-sm">
        {m.error_generic()}
      </p>
    ) : (
      <p className="text-muted-foreground text-sm">{m.loading()}</p>
    );
  }
  const { broker, slo, cron, storedFiles, incidents, apiVersions } = status.data;
  return (
    <>
      <SloCard slo={slo} />
      <BrokerCard broker={broker} />
      <CronCard cron={cron} />
      <FilesCard files={storedFiles} />
      <IncidentsCard incidents={incidents} />
      <ApiVersionsCard versions={apiVersions} />
    </>
  );
}

export function SystemSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage title={systemText.system_title()}>
      {workspace === undefined ? null : <SystemStatusCards workspaceId={workspace.id} />}
    </SettingsPage>
  );
}
