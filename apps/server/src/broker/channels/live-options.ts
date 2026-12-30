import { isProviderFailure } from '@kronaut/core';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { openAccountCall } from '../../infrastructure/credentials/provider-call.ts';

type Input = BrokerInput<'channel.live_options'>;
type Answer = BrokerAnswer<'channel.live_options'>;
type Read = NonNullable<ProviderEntry['runtime']['liveAccountOptions']>;

interface Target {
  readonly entry: ProviderEntry;
  readonly read: Read;
  readonly input: Parameters<Read>[1];
}

function load(deps: NetworkDeps, { workspaceId, accountId }: Input): Promise<Target | null> {
  return inWorkspace(deps, workspaceId, async (trx) => {
    const account = await trx
      .selectFrom('social_accounts')
      .select(['id', 'provider', 'provider_app_id', 'provider_account_id', 'handle', 'status'])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', accountId)
      .executeTakeFirst();
    if (account?.status !== 'active') return null;
    const entry = deps.providers.get(account.provider);
    const read = entry?.runtime.liveAccountOptions;
    if (entry === undefined || read === undefined) {
      throw new InvalidRequest('the network has no live options');
    }
    const kind = entry.manifest.auth.kind;
    const call = await openAccountCall(trx, deps, { workspaceId, account, kind });
    if (typeof call === 'string' || call.app.status !== 'active') return null;
    return { entry, read, input: call.input((value) => entry.runtime.parseCredentials(value)) };
  });
}

// Only the error's name is logged: a parse error can quote the credential it read.
function reasonOf(err: unknown): string {
  if (isProviderFailure(err)) return err.error.kind;
  return err instanceof Error ? err.name : 'unknown';
}

export async function liveOptions(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  try {
    const target = await load(deps, input);
    if (target === null) return { kind: 'unreachable' };
    const found = await target.read(networkContext(deps, target.entry, signal), target.input);
    return {
      kind: 'options',
      nickname: found.nickname ?? null,
      avatarUrl: found.avatarUrl ?? null,
      options: Object.fromEntries(
        Object.entries(found.options).map(([key, list]) => [
          key,
          list.map(({ value, label }) => ({ value, label })),
        ]),
      ),
      disabled: [...found.disabled],
      maxVideoDurationSec: found.maxVideoDurationSec ?? null,
    };
  } catch (err) {
    if (err instanceof InvalidRequest) throw err;
    const level = isProviderFailure(err) ? 'warn' : 'error';
    deps.logger[level]({ reason: reasonOf(err) }, 'live account options read failed');
    return { kind: 'unreachable' };
  }
}
