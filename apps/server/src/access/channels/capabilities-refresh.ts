import type { Actor, Database } from '@kronaut/db';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';

export interface CapabilitiesDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
}

const CAPABILITIES_MAX_AGE = Temporal.Duration.from({ hours: 24 });
const WALK = { task: CRON_TASKS.accountCapabilitiesRefresh, closed: 'visit' } as const;
const SYSTEM: Actor = { kind: 'system' };

function fetchedBefore(capabilities: unknown, cutoff: Temporal.Instant): boolean {
  const fetchedAt =
    typeof capabilities === 'object' && capabilities !== null
      ? (capabilities as { fetchedAt?: unknown }).fetchedAt
      : undefined;
  if (typeof fetchedAt !== 'string') return true;
  try {
    return Temporal.Instant.compare(Temporal.Instant.from(fetchedAt), cutoff) < 0;
  } catch (error) {
    if (error instanceof RangeError) return true;
    throw error;
  }
}

async function staleAccounts(
  deps: CapabilitiesDeps,
  workspaceId: string,
  providers: readonly string[],
): Promise<string[]> {
  const rows = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .selectFrom('social_accounts as a')
      .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
      .select(['a.id', 'a.capabilities'])
      .where('a.workspace_id', '=', workspaceId)
      .where('a.status', '=', 'active')
      .where('a.provider', 'in', providers)
      .where('p.instance_host', '<>', '')
      .execute(),
  );
  const cutoff = deps.now().subtract(CAPABILITIES_MAX_AGE);
  return rows.filter((row) => fetchedBefore(row.capabilities, cutoff)).map((row) => row.id);
}

export async function refreshCapabilities(deps: CapabilitiesDeps): Promise<string> {
  const providers = deps.providers
    .list()
    .filter((entry) => entry.runtime.readInstanceCapabilities !== undefined)
    .map((entry) => entry.manifest.id);
  const counts = { accounts: 0, updated: 0, unreachable: 0, failed: 0 };
  if (providers.length === 0) return JSON.stringify(counts);
  return await sweepCron(deps, WALK, counts, async (workspaceId) => {
    for (const accountId of await staleAccounts(deps, workspaceId, providers)) {
      const channel = { workspaceId, accountId };
      const { result } = await askBroker(deps.broker, 'channel.capabilities', channel);
      counts.accounts++;
      if (result === 'updated') counts.updated++;
      if (result === 'unreachable') counts.unreachable++;
    }
  });
}
