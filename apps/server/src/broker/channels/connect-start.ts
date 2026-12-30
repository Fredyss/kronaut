import { byKind, isProviderFailure, type ProviderApp } from '@kronaut/core';
import { oauthEntry, redirectUri } from '../../access/channels/deps.ts';
import { normalizeInstanceHost } from '../../access/channels/instance-host.ts';
import { connectAppId } from '../../access/channels/workspace-apps/store.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { activeApp } from './deps.ts';
import { registeredAppId, registerInstanceApp } from './instance-apps.ts';
import { keepPending, newToken, tokenHash } from './pending.ts';

type Input = BrokerInput<'channel.connect_start'>;
type Answer = BrokerAnswer<'channel.connect_start'>;
type FailureCode = Extract<Answer, { readonly kind: 'failed' }>['code'];

function checkedEntry(deps: NetworkDeps, { provider, instanceHost }: Input): ProviderEntry {
  const entry = oauthEntry(deps.providers, provider);
  if (entry === undefined) throw new InvalidRequest('the network has no connect link');
  const scoped = entry.manifest.auth.instanceScoped === true;
  const usable = instanceHost !== null && normalizeInstanceHost(instanceHost) === instanceHost;
  if (scoped ? !usable : instanceHost !== null) {
    throw new InvalidRequest('the server address does not fit the network');
  }
  return entry;
}

function failureCode(deps: NetworkDeps, err: unknown): FailureCode {
  if (!isProviderFailure(err)) throw err;
  deps.logger.warn({ kind: err.error.kind }, 'channel connect start failed');
  const unreachable = (): FailureCode => 'unreachable';
  return byKind<FailureCode>(err.error, {
    app_config: () => 'app_config',
    permanent: () => 'rejected',
    transient: unreachable,
    ambiguous: unreachable,
    rate_limited: unreachable,
    duplicate: unreachable,
    auth_expired: unreachable,
    auth_revoked: unreachable,
  });
}

type Chosen =
  | { readonly kind: 'chosen'; readonly appId: string; readonly app: ProviderApp }
  | Exclude<Answer, { readonly kind: 'started' }>;

async function appIdFor(
  deps: NetworkDeps,
  entry: ProviderEntry,
  input: Input,
  signal: AbortSignal,
): Promise<string | null | 'registration_needed'> {
  const { workspaceId, instanceHost: host } = input;
  if (host === null) {
    return await inWorkspace(deps, workspaceId, (trx) =>
      connectAppId(trx, entry.manifest, workspaceId),
    );
  }
  const target = { entry, workspaceId, host, redirectUri: redirectUri(deps, input.provider, host) };
  const registered = await registeredAppId(deps, target);
  if (registered !== null) return registered;
  if (!input.mayRegister) return 'registration_needed';
  return await registerInstanceApp(deps, target, signal);
}

async function chooseApp(
  deps: NetworkDeps,
  entry: ProviderEntry,
  input: Input,
  signal: AbortSignal,
): Promise<Chosen> {
  const noApp = { kind: 'failed', code: 'app_config' } as const;
  let appId: string | null;
  try {
    appId = await appIdFor(deps, entry, input, signal);
  } catch (err) {
    return { kind: 'failed', code: failureCode(deps, err) };
  }
  if (appId === 'registration_needed') return { kind: 'registration_needed' };
  if (appId === null) return noApp;
  const app = await activeApp(deps, { workspaceId: input.workspaceId, appId }, { use: 'connect' });
  return app === null ? noApp : { kind: 'chosen', appId, app };
}

export async function startConnect(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  const { workspaceId, provider, loginHint, who } = input;
  const entry = checkedEntry(deps, input);
  const chosen = await chooseApp(deps, entry, input, signal);
  if (chosen.kind !== 'chosen') return chosen;
  const { appId, app } = chosen;
  const state = newToken();
  let started: Awaited<ReturnType<typeof entry.runtime.connectStart>>;
  try {
    started = await entry.runtime.connectStart(networkContext(deps, entry, signal), {
      app,
      redirectUri: redirectUri(deps, provider, input.instanceHost),
      state,
      ...(loginHint === null ? {} : { loginHint }),
    });
  } catch (err) {
    return { kind: 'failed', code: failureCode(deps, err) };
  }
  const { authorizationUrl, pending } = started;
  await inWorkspace(deps, workspaceId, (trx) =>
    keepPending(trx, deps, state, {
      step: 'callback',
      workspaceId,
      userId: who.userId,
      sessionHash: input.sessionHash,
      provider,
      providerAppId: appId,
      clientKeyId: app.signingKey?.id ?? null,
      content: pending,
    }),
  );
  return { kind: 'started', authorizationUrl, stateHash: tokenHash(state).toString('hex') };
}
