import type { TenantDb } from '@kronaut/db';
import { type AppKey, appKey } from '../../access/channels/ready/ready-providers.ts';

export const INSTANCE_APP_STATUSES = ['active', 'misconfigured', 'disabled', 'none'] as const;

export type InstanceAppStatus = (typeof INSTANCE_APP_STATUSES)[number];

export interface InstanceAppState {
  readonly status: InstanceAppStatus;
  readonly key: AppKey;
}

function rank(status: InstanceAppStatus): number {
  return INSTANCE_APP_STATUSES.indexOf(status);
}

function asStatus(status: string): InstanceAppStatus {
  if (!(INSTANCE_APP_STATUSES as readonly string[]).includes(status)) {
    throw new Error(`provider_apps has an unknown status: ${status}`);
  }
  return status as InstanceAppStatus;
}

export async function instanceAppStates(
  trx: TenantDb,
): Promise<ReadonlyMap<string, InstanceAppState>> {
  const rows = await trx
    .selectFrom('provider_apps as p')
    .select(['p.provider', 'p.status', appKey.as('key')])
    .where('p.workspace_id', 'is', null)
    .where('p.instance_host', '=', '')
    .execute();
  const states = new Map<string, InstanceAppState>();
  for (const row of rows) {
    const status = asStatus(row.status);
    const current = states.get(row.provider);
    if (current === undefined || rank(status) < rank(current.status))
      states.set(row.provider, { status, key: row.key });
  }
  return states;
}
