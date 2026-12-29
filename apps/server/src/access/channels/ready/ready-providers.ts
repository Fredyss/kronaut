import type { ProviderManifest } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { ProviderEntry, ProviderRegistry } from '../../../base/providers/providers.ts';

export type AppKey = 'active' | 'pending' | 'none';

export const appKey = sql<AppKey>`(
  select case when count(*) = 0 then 'none' when bool_or(k.status = 'active') then 'active' else 'pending' end
  from provider_app_keys k where k.provider_app_id = p.id
)`;

export function signingKeyReady(manifest: ProviderManifest | undefined, key: AppKey): boolean {
  if (key === 'none') return manifest?.registration.kind !== 'metadata_url';
  return key === 'active';
}

function registersOnDemand({ manifest, runtime }: ProviderEntry): boolean {
  return manifest.auth.instanceScoped === true && runtime.registerApp !== undefined;
}

function takesWorkspaceApp(providers: ProviderRegistry, provider: string): boolean {
  return providers.get(provider)?.manifest.workspaceApps === true;
}

export async function readyProviders(
  trx: TenantDb,
  providers: ProviderRegistry,
  workspaceId: string,
): Promise<ReadonlySet<string>> {
  const rows = await trx
    .selectFrom('provider_apps as p')
    .select(['p.provider', 'p.workspace_id', 'p.status', appKey.as('key')])
    .where('p.status', '<>', 'disabled')
    .where('p.instance_host', '=', '')
    .where((eb) =>
      eb.or([eb('p.workspace_id', 'is', null), eb('p.workspace_id', '=', workspaceId)]),
    )
    .execute();
  const active = rows.filter((row) => row.status === 'active');
  const instance = active.filter((row) => row.workspace_id === null);
  const own = rows.filter(
    (row) => row.workspace_id !== null && takesWorkspaceApp(providers, row.provider),
  );
  const broughtOwn = new Set(own.map((row) => row.provider));
  const apps = new Map<string, number>();
  for (const row of instance) apps.set(row.provider, (apps.get(row.provider) ?? 0) + 1);
  return new Set([
    ...instance
      .filter((row) => apps.get(row.provider) === 1 && !broughtOwn.has(row.provider))
      .filter((row) => signingKeyReady(providers.get(row.provider)?.manifest, row.key))
      .map((row) => row.provider),
    ...own.filter((row) => row.status === 'active').map((row) => row.provider),
    ...providers
      .list()
      .filter(registersOnDemand)
      .map(({ manifest }) => manifest.id),
  ]);
}
