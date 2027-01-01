import type { Actor, TenantDb } from '@kronaut/db';
import { type SweepDeps, visitWorkspaces } from '../../infrastructure/jobs/workspace-sweep.ts';

const CLI: Actor = { kind: 'system' };

export interface UsedApp {
  readonly provider: string;
  readonly host: string;
  readonly clientId: string;
  readonly status: string;
}

export interface WorkspaceTargets {
  readonly id: string;
  readonly slug: string;
  readonly webhooks: readonly string[];
  readonly shorteners: readonly string[];
  readonly apps: readonly UsedApp[];
}

export interface BrokerReview {
  readonly serverApps: readonly UsedApp[];
  readonly workspaces: readonly WorkspaceTargets[];
  readonly failed: number;
}

async function usedApps(trx: TenantDb, workspaceId: string | null): Promise<UsedApp[]> {
  const rows = await trx
    .selectFrom('provider_apps')
    .select(['provider', 'instance_host', 'client_id', 'status'])
    .where('workspace_id', workspaceId === null ? 'is' : '=', workspaceId)
    .orderBy('provider')
    .orderBy('instance_host')
    .orderBy('id')
    .execute();
  return rows.map(({ provider, instance_host, client_id, status }) => ({
    provider,
    host: instance_host,
    clientId: client_id,
    status,
  }));
}

async function targetsOf(trx: TenantDb, id: string): Promise<WorkspaceTargets | null> {
  const workspace = await trx
    .selectFrom('workspaces')
    .select('slug')
    .where('id', '=', id)
    .executeTakeFirst();
  if (workspace === undefined) return null;
  const webhooks = await trx
    .selectFrom('webhook_endpoints')
    .select('url')
    .where('workspace_id', '=', id)
    .orderBy('id')
    .execute();
  const shorteners = await trx
    .selectFrom('link_shorteners')
    .select('base_url')
    .where('workspace_id', '=', id)
    .execute();
  return {
    id,
    slug: workspace.slug,
    // The rest of a webhook's address can hold a token of the service behind it.
    webhooks: webhooks.map(({ url }) => new URL(url).host),
    shorteners: shorteners.map(({ base_url }) => new URL(base_url).href),
    apps: await usedApps(trx, id),
  };
}

export async function reviewBroker(deps: SweepDeps): Promise<BrokerReview> {
  const serverApps = await deps.db.withActor(CLI, (trx) => usedApps(trx, null));
  const workspaces: WorkspaceTargets[] = [];
  const walk = { task: 'cli.broker-review', closed: 'visit' } as const;
  const failed = await visitWorkspaces(deps, walk, async (workspaceId) => {
    const found = await deps.db.withTenant(workspaceId, CLI, (trx) => targetsOf(trx, workspaceId));
    if (found !== null) workspaces.push(found);
  });
  return { serverApps, workspaces, failed };
}
