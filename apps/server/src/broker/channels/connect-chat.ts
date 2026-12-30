import { byKind, isChatRuntime, isProviderFailure } from '@kronaut/core';
import { liveWorkspaceApp } from '../../access/channels/workspace-apps/store.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import { holdSecretsOf } from '../../base/broker/secrets.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { activeApp } from './deps.ts';
import { markAppMisconfigured } from './instance-apps.ts';
import { offer } from './offers.ts';

type Input = BrokerInput<'channel.connect_chat'>;
type Answer = BrokerAnswer<'channel.connect_chat'>;
type FailureCode = Extract<Answer, { readonly kind: 'failed' }>['code'];

const CHAT_CODES: ReadonlySet<string> = new Set<FailureCode>([
  'chat_not_found',
  'not_a_channel',
  'bot_not_admin',
]);

function chatEntry(deps: NetworkDeps, provider: string) {
  const entry = deps.providers.get(provider);
  const runtime = entry?.runtime;
  if (entry?.manifest.auth.connect !== 'chat' || runtime === undefined || !isChatRuntime(runtime)) {
    throw new InvalidRequest('the network connects no chats');
  }
  return { entry, runtime };
}

async function failureOf(
  deps: NetworkDeps,
  { workspaceId, who }: Input,
  { appId, err }: { readonly appId: string; readonly err: unknown },
): Promise<Answer> {
  if (!isProviderFailure(err)) throw err;
  deps.logger.warn({ kind: err.error.kind }, 'chat connect failed');
  const unreachable = async (): Promise<FailureCode> => 'unreachable';
  const code = await byKind<Promise<FailureCode>>(err.error, {
    app_config: async ({ code }) => {
      await markAppMisconfigured(deps, { appId, workspaceId, code, requestId: who.requestId });
      return 'app_config';
    },
    permanent: async ({ code }) =>
      CHAT_CODES.has(code) ? (code as FailureCode) : 'provider_rejected',
    transient: unreachable,
    ambiguous: unreachable,
    rate_limited: unreachable,
    duplicate: unreachable,
    auth_expired: unreachable,
    auth_revoked: unreachable,
  });
  return { kind: 'failed', code };
}

export async function connectChat(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  const { workspaceId, provider, chat, who } = input;
  const { entry, runtime } = chatEntry(deps, provider);
  const live = await inWorkspace(deps, workspaceId, (trx) =>
    liveWorkspaceApp(trx, workspaceId, provider, { lock: false }),
  );
  if (live === null) return { kind: 'failed', code: 'app_config' };
  const appId = live.id;
  const app = await activeApp(deps, { workspaceId, appId }, { use: 'connect' });
  if (app === null) return { kind: 'failed', code: 'app_config' };
  try {
    const account = await runtime.connectChat(networkContext(deps, entry, signal), { app, chat });
    holdSecretsOf(account.credentials);
    const found = { workspaceId, userId: who.userId, provider, providerAppId: appId };
    const offerId = await offer(deps, { ...found, clientKeyId: null, accounts: [account] });
    return { kind: 'offered', offerId };
  } catch (err) {
    return await failureOf(deps, input, { appId, err });
  }
}
