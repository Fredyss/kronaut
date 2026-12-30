import {
  byKind,
  type ConnectedAccount,
  isProviderFailure,
  MAX_CONNECT_ACCOUNTS,
  type ProviderFailure,
  type ProviderState,
  TOO_MANY_ACCOUNTS,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { ConnectFailure, loggable, providerReason } from '../../access/channels/connect-failure.ts';
import { oauthEntry, redirectUri } from '../../access/channels/deps.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { MAX_CONNECT_CANDIDATES } from '../../base/broker/channel-actions.ts';
import { holdSecret, holdSecretsOf } from '../../base/broker/secrets.ts';
import { constantTimeEqual } from '../../base/crypto/crypto.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { activeApp } from './deps.ts';
import { markAppMisconfigured } from './instance-apps.ts';
import { offer } from './offers.ts';
import { type PendingConnect, takePending } from './pending.ts';

type Input = BrokerInput<'channel.connect_finish'>;
type Answer = BrokerAnswer<'channel.connect_finish'>;
type Accounts = readonly ConnectedAccount<unknown>[];

async function hostOf(trx: TenantDb, { providerAppId }: PendingConnect): Promise<string | null> {
  const app = await trx
    .selectFrom('provider_apps')
    .select('instance_host')
    .where('id', '=', providerAppId)
    .executeTakeFirst();
  return app === undefined || app.instance_host === '' ? null : app.instance_host;
}

// A callback on the address of another server is refused before any server gets the code.
async function claim(deps: NetworkDeps, input: Input): Promise<PendingConnect> {
  const { workspaceId, provider, params, who } = input;
  const { state } = params;
  if (state === undefined) throw new ConnectFailure('state_invalid');
  const ref = { step: 'callback', workspaceId, token: state } as const;
  const { pending, host } = await inWorkspace(deps, workspaceId, async (trx) => {
    const taken = await takePending(trx, deps, ref);
    return { pending: taken, host: taken === null ? null : await hostOf(trx, taken) };
  });
  if (pending === null || pending.provider !== provider || host !== input.instanceHost) {
    throw new ConnectFailure('state_invalid');
  }
  const sameSession = constantTimeEqual(
    Buffer.from(pending.sessionHash ?? ''),
    Buffer.from(input.sessionHash),
  );
  if (pending.userId !== who.userId || !sameSession) throw new ConnectFailure('session_mismatch');
  return pending;
}

function refusedByPerson({ error }: Input['params']): void {
  if (error === undefined) return;
  throw new ConnectFailure(error === 'access_denied' ? 'provider_denied' : 'provider_error', {
    callbackError: loggable(error),
  });
}

async function finishFailure(
  deps: NetworkDeps,
  app: { readonly appId: string; readonly workspaceId: string; readonly requestId: string },
  err: ProviderFailure,
): Promise<ConnectFailure> {
  const failed = async () => new ConnectFailure('provider_error', providerReason(err));
  return await byKind<Promise<ConnectFailure>>(err.error, {
    permanent: async ({ code }) =>
      code === TOO_MANY_ACCOUNTS ? new ConnectFailure('too_many_accounts') : failed(),
    app_config: async ({ code }) => {
      await markAppMisconfigured(deps, { ...app, code });
      return new ConnectFailure('app_config', providerReason(err));
    },
    transient: failed,
    ambiguous: failed,
    rate_limited: failed,
    duplicate: failed,
    auth_expired: failed,
    auth_revoked: failed,
  });
}

async function exchange(
  deps: NetworkDeps,
  { entry, pending, input }: Claimed,
  signal: AbortSignal,
): Promise<Accounts> {
  const { workspaceId, providerAppId: appId, clientKeyId: keyId } = pending;
  const app = await activeApp(deps, { workspaceId, appId }, { use: 'bound', keyId });
  if (app === null) throw new ConnectFailure('app_config');
  try {
    return await entry.runtime.connectFinish(networkContext(deps, entry, signal), {
      app,
      redirectUri: redirectUri(deps, pending.provider, input.instanceHost),
      pending: pending.content as ProviderState,
      params: input.params,
    });
  } catch (err) {
    const { requestId } = input.who;
    if (isProviderFailure(err)) {
      throw await finishFailure(deps, { appId, workspaceId, requestId }, err);
    }
    const errorName = loggable(err instanceof Error ? err.name : typeof err);
    deps.logger.error({ errorName }, 'channel connect finish threw');
    throw new ConnectFailure('provider_error', providerReason(err));
  }
}

interface Claimed {
  readonly entry: ProviderEntry;
  readonly pending: PendingConnect;
  readonly input: Input;
}

async function finish(deps: NetworkDeps, input: Input, signal: AbortSignal): Promise<Answer> {
  for (const name of ['code', 'state']) holdSecret(input.params[name] ?? '');
  const pending = await claim(deps, input);
  refusedByPerson(input.params);
  const entry = oauthEntry(deps.providers, pending.provider);
  if (entry === undefined) throw new ConnectFailure('provider_error');
  const accounts = await exchange(deps, { entry, pending, input }, signal);
  for (const { credentials } of accounts) holdSecretsOf(credentials);
  if (accounts.length === 0) throw new ConnectFailure('no_accounts');
  const choose = entry.manifest.auth.connectPicker === 'kronaut';
  if (accounts.length > (choose ? MAX_CONNECT_CANDIDATES : MAX_CONNECT_ACCOUNTS)) {
    throw new ConnectFailure('too_many_accounts');
  }
  const { workspaceId, userId, provider, providerAppId, clientKeyId } = pending;
  const found = { workspaceId, userId, provider, providerAppId, clientKeyId, accounts };
  return { kind: 'offered', offerId: await offer(deps, found), choose };
}

export async function finishConnect(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  try {
    return await finish(deps, input, signal);
  } catch (err) {
    if (!(err instanceof ConnectFailure)) throw err;
    if (err.code === 'forbidden' || err.code === 'server_error') throw err;
    return { kind: 'failed', code: err.code, reason: err.reason };
  }
}
