import type { TenantDb } from '@kronaut/db';
import { CommandError } from './errors.ts';
import { instanceApps, type ServerApp } from './provider-app-store.ts';

export async function serverApps(trx: TenantDb, provider: string): Promise<readonly ServerApp[]> {
  return await instanceApps(trx, provider)
    .select(['client_id', 'status'])
    .orderBy('created_at')
    .orderBy('id')
    .execute();
}

export function namedOrOnly(
  apps: readonly ServerApp[],
  provider: string,
  clientId: string | undefined,
): ServerApp | undefined {
  if (clientId !== undefined) return apps.find((app) => app.client_id === clientId);
  if (apps.length > 1) {
    const list = apps.map((app) => `${app.client_id} (${app.status})`).join(', ');
    throw new CommandError((m) => m.provider_app_choose({ provider, list }));
  }
  return apps[0];
}
