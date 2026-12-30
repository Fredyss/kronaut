import { isProviderFailure } from '@kronaut/core';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { PROVIDER_EGRESS, type ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';

// The daily run asks channel by channel, and many of them sit on one server. It is read once for all of them, so the
// read doesn't end with the call that started it.
const KEPT_MS = 10 * 60_000;
const MOST_HOSTS = 1000;

type Input = BrokerInput<'channel.capabilities'>;
type Capabilities = Readonly<Record<string, unknown>>;

interface Read {
  readonly at: number;
  readonly found: Promise<Capabilities | null>;
}

async function readHost(
  deps: NetworkDeps,
  entry: ProviderEntry,
  host: string,
): Promise<Capabilities | null> {
  const signal = AbortSignal.timeout(PROVIDER_EGRESS.timeoutMs);
  try {
    const read = entry.runtime.readInstanceCapabilities;
    return (await read?.(networkContext(deps, entry, signal), host)) ?? null;
  } catch (err) {
    const reason = isProviderFailure(err) ? err.error.kind : 'error';
    deps.logger.warn(
      { provider: entry.manifest.id, host, reason },
      'instance capabilities refresh failed; keeping the stored values',
    );
    return null;
  }
}

function channelHost(deps: NetworkDeps, { workspaceId, accountId }: Input) {
  return inWorkspace(deps, workspaceId, (trx) =>
    trx
      .selectFrom('social_accounts as a')
      .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
      .select(['a.provider', 'p.instance_host as host'])
      .where('a.workspace_id', '=', workspaceId)
      .where('a.id', '=', accountId)
      .where('a.status', '=', 'active')
      .where('p.instance_host', '<>', '')
      .executeTakeFirst(),
  );
}

export function capabilitiesReader(deps: NetworkDeps) {
  const reads = new Map<string, Read>();

  function capabilitiesOf(entry: ProviderEntry, host: string) {
    const key = `${entry.manifest.id}\n${host}`;
    const now = performance.now();
    const kept = reads.get(key);
    if (kept !== undefined && now - kept.at < KEPT_MS) return kept.found;
    if (reads.size >= MOST_HOSTS) reads.clear();
    const found = readHost(deps, entry, host);
    reads.set(key, { at: now, found });
    return found;
  }

  return async (input: Input): Promise<BrokerAnswer<'channel.capabilities'>> => {
    const { workspaceId, accountId } = input;
    const channel = await channelHost(deps, input);
    const entry = deps.providers.get(channel?.provider ?? '');
    if (channel === undefined || entry?.runtime.readInstanceCapabilities === undefined) {
      return { result: 'skipped' };
    }
    const capabilities = await capabilitiesOf(entry, channel.host);
    if (capabilities === null) return { result: 'unreachable' };
    const { numUpdatedRows } = await inWorkspace(deps, workspaceId, (trx) =>
      trx
        .updateTable('social_accounts')
        .set({ capabilities: JSON.stringify(capabilities) })
        .where('workspace_id', '=', workspaceId)
        .where('id', '=', accountId)
        .where('status', '=', 'active')
        .executeTakeFirstOrThrow(),
    );
    return { result: numUpdatedRows > 0n ? 'updated' : 'skipped' };
  };
}
