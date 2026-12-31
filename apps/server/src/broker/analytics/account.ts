import {
  type AccountMetrics,
  type AccountProfile,
  isProviderFailure,
  type ProviderError,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { withoutSecrets } from '../../base/broker/secrets.ts';
import { profileText } from '../../base/providers/profile-text.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { type Channel, READ_MS, type Source, sourceOf } from '../../broker-steps/network/source.ts';
import { flagAccount } from '../../broker-steps/refresh/incidents.ts';
import { deadGrant, followerFailure } from './failure-policy.ts';
import { metricValue } from './metric-value.ts';

type Answer = BrokerAnswer<'analytics.account'>;

// The app reads these columns, and the network could repeat a secret in them.
async function saveProfile(trx: TenantDb, channel: Channel, found: AccountProfile) {
  const profile = withoutSecrets(found);
  const next = {
    display_name: profileText(profile.displayName),
    handle: profile.handle === undefined ? null : profileText(profile.handle),
    profile_url: profile.profileUrl ?? null,
  };
  await trx
    .updateTable('social_accounts')
    .set(next)
    .where('workspace_id', '=', channel.workspaceId)
    .where('id', '=', channel.accountId)
    .where('status', '=', 'active')
    .where((eb) =>
      eb.or([
        eb('display_name', '<>', next.display_name),
        eb('handle', 'is distinct from', next.handle),
        eb('profile_url', 'is distinct from', next.profile_url),
      ]),
    )
    .execute();
}

async function flagDeadGrant(deps: NetworkDeps, source: Source, error: ProviderError) {
  const incident = deadGrant(error);
  if (incident === null || source.entry.manifest.dataRetention === undefined) return;
  const { workspaceId, accountId, fence } = source;
  await inWorkspace(deps, workspaceId, (trx) =>
    flagAccount(trx, { workspaceId, socialAccountId: accountId, fence, incident }),
  );
}

async function failed(deps: NetworkDeps, source: Source, error: ProviderError): Promise<Answer> {
  deps.logger.warn(
    { accountId: source.accountId, reason: error.kind },
    'the follower count could not be read',
  );
  await flagDeadGrant(deps, source, error);
  return followerFailure(error, deps.now());
}

export async function readAccount(
  deps: NetworkDeps,
  input: BrokerInput<'analytics.account'>,
  signal: AbortSignal,
): Promise<Answer> {
  const source = await inWorkspace(deps, input.workspaceId, (trx) => sourceOf(trx, deps, input));
  if (source === 'unreadable') return { kind: 'unreadable' };
  const { accountMetrics } = source?.entry.runtime ?? {};
  if (source === null || accountMetrics === undefined) return { kind: 'skipped' };
  let metrics: AccountMetrics;
  try {
    metrics = await accountMetrics(
      networkContext(deps, source.entry, signal, READ_MS),
      source.input,
    );
  } catch (err) {
    if (!isProviderFailure(err)) throw err;
    return await failed(deps, source, err.error);
  }
  const { profile, apiVersion, followers } = metrics;
  if (profile !== undefined) {
    await inWorkspace(deps, input.workspaceId, (trx) => saveProfile(trx, input, profile));
  }
  return { kind: 'read', apiVersion, followers: metricValue(followers) };
}
