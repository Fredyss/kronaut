import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { canReadSystem } from '../../lists/system/status.ts';
import type { NetworkSetup } from '../../records/channels/network-setup.ts';
import { liveApp, workspaceAppsQuery } from '../../records/workspace-apps/queries.ts';

function guidesFor(me: Me | undefined): NetworkSetup['guides'] {
  if (canReadSystem(me)) return 'here';
  return me?.instanceAdminsConfigured === false ? 'docs' : 'none';
}

export function useNetworkSetup(workspaceId: string): NetworkSetup {
  const client = useApiClient();
  const guides = guidesFor(useQuery(meQuery(client)).data);
  const apps = useQuery(workspaceAppsQuery(client, workspaceId)).data;
  const supported = apps?.supported ?? [];
  const live = apps === undefined ? [] : supported.filter((id) => liveApp(apps, id) !== undefined);
  return { guides, ownApps: new Set(supported), liveOwnApps: new Set(live) };
}
