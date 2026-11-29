import type { TenantDb } from '@kronaut/db';

export const INSTANCE_APP_STATUSES = ['active', 'misconfigured', 'disabled', 'none'] as const;

export type InstanceAppStatus = (typeof INSTANCE_APP_STATUSES)[number];

function rank(status: InstanceAppStatus): number {
  return INSTANCE_APP_STATUSES.indexOf(status);
}

function asStatus(status: string): InstanceAppStatus {
  if (!(INSTANCE_APP_STATUSES as readonly string[]).includes(status)) {
    throw new Error(`provider_apps has an unknown status: ${status}`);
  }
  return status as InstanceAppStatus;
}

export async function instanceAppStatuses(
  trx: TenantDb,
): Promise<ReadonlyMap<string, InstanceAppStatus>> {
  const rows = await trx
    .selectFrom('provider_apps')
    .select(['provider', 'status'])
    .where('workspace_id', 'is', null)
    .where('instance_host', '=', '')
    .execute();
  const statuses = new Map<string, InstanceAppStatus>();
  for (const row of rows) {
    const status = asStatus(row.status);
    const current = statuses.get(row.provider);
    if (current === undefined || rank(status) < rank(current)) statuses.set(row.provider, status);
  }
  return statuses;
}
