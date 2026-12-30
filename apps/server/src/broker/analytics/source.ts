import type { RefreshInput } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { secretFreeLogger } from '../../base/broker/secrets.ts';
import { createBaseContext, type ProviderEntry } from '../../base/providers/providers.ts';
import {
  openAccountCall,
  type ProviderCall,
} from '../../infrastructure/credentials/provider-call.ts';
import type { ChannelDeps } from '../channels/deps.ts';

// Below the action's own limit, so a slow network counts as a failed read and not as a broker that is silent.
const READ_MS = 75_000;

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
  deps: ChannelDeps,
  { workspaceId, accountId }: Channel,
): Promise<Source | null> {
  const account = await trx
    .selectFrom('social_accounts')
    .select(['id', 'provider', 'provider_app_id', 'provider_account_id', 'handle'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .where('status', '=', 'active')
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
  deps: ChannelDeps,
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

export function readContext(deps: ChannelDeps, entry: ProviderEntry, signal: AbortSignal) {
  return createBaseContext(
    entry,
    secretFreeLogger(deps.logger.child({ provider: entry.manifest.id })),
    AbortSignal.any([signal, AbortSignal.timeout(READ_MS)]),
    deps.now,
  );
}

export function metricValue(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
