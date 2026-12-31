import type { RefreshInput } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import type { NetworkDeps } from '../../broker-steps/network/deps.ts';
import {
  openAccountCall,
  type ProviderCall,
} from '../../infrastructure/credentials/provider-call.ts';

// Below the action's own limit, so a slow network counts as a failed read and not as a broker that is silent.
export const READ_MS = 75_000;

export interface Channel {
  readonly workspaceId: string;
  readonly accountId: string;
}

export interface Source extends Channel {
  readonly entry: ProviderEntry;
  readonly fence: ProviderCall['fence'];
  readonly input: RefreshInput<unknown>;
}

async function loadSource(
  trx: TenantDb,
  deps: NetworkDeps,
  { workspaceId, accountId }: Channel,
): Promise<Source | null> {
  const account = await trx
    .selectFrom('social_accounts as a')
    .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
    .select(['a.id', 'a.provider', 'a.provider_app_id', 'a.provider_account_id', 'a.handle'])
    .where('a.workspace_id', '=', workspaceId)
    .where('a.id', '=', accountId)
    .where('a.status', '=', 'active')
    .where('p.status', '=', 'active')
    .executeTakeFirst();
  const entry = deps.providers.get(account?.provider ?? '');
  if (account === undefined || entry === undefined) return null;
  const { kind } = entry.manifest.auth;
  const call = await openAccountCall(trx, deps, { workspaceId, account, kind });
  if (typeof call === 'string') return null;
  const input = call.input((value) => entry.runtime.parseCredentials(value));
  return { workspaceId, accountId, entry, fence: call.fence, input };
}

// A credential the runtime cannot parse stays broken until the channel is reconnected; skip it, don't fail the run.
export async function sourceOf(
  trx: TenantDb,
  deps: NetworkDeps,
  channel: Channel,
): Promise<Source | 'unreadable' | null> {
  try {
    return await loadSource(trx, deps, channel);
  } catch (err) {
    if (!(err instanceof Error) || err.name !== 'ZodError') throw err;
    deps.logger.error(
      { accountId: channel.accountId },
      'stored credentials for a channel could not be read',
    );
    return 'unreadable';
  }
}

export function metricValue(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
