import { createHash } from 'node:crypto';
import { type BotIdentity, byKind, isChatRuntime, isProviderFailure } from '@kronaut/core';
import { liveWorkspaceApp } from '../../access/channels/workspace-apps/store.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import { holdSecret, withoutSecrets } from '../../base/broker/secrets.ts';
import { type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { sealWorkspaceBotToken } from '../../infrastructure/credentials/credential-store.ts';
import {
  asPerson,
  checkedEntry,
  recorded,
  refusalOf,
  register,
  replaceSealed,
} from './workspace-apps.ts';

const KEPT_MS = 60_000;
const MOST_KEPT = 1000;

type Change = BrokerInput<'app.save_bot_token'>;
type Check = BrokerAnswer<'app.check_bot_token'>;

interface Checked {
  readonly bot: BotIdentity;
  readonly at: number;
}

// Bound to the person and the workspace. The token itself isn't kept.
function keyOf({ workspaceId, provider, botToken, who }: Change): string {
  const parts = JSON.stringify([workspaceId, provider, who.userId, botToken]);
  return createHash('sha256').update(parts, 'utf8').digest('hex');
}

function failureOf(deps: NetworkDeps, err: unknown): Check {
  if (!isProviderFailure(err)) throw err;
  deps.logger.warn({ kind: err.error.kind }, 'bot token check failed');
  const refused = (): Check => ({ result: 'refused' });
  const unreachable = (): Check => ({ result: 'unreachable' });
  return byKind<Check>(err.error, {
    app_config: refused,
    permanent: refused,
    transient: unreachable,
    ambiguous: unreachable,
    rate_limited: unreachable,
    duplicate: unreachable,
    auth_expired: unreachable,
    auth_revoked: unreachable,
  });
}

// A new token for the same bot keeps the row. Another bot is refused: the channels made the old one their admin.
async function save(
  deps: NetworkDeps,
  input: Change,
  bot: BotIdentity,
): Promise<BrokerAnswer<'app.save_bot_token'>> {
  const { workspaceId, provider, botToken } = input;
  const seal = (id: string) => ({
    ...sealWorkspaceBotToken(deps.keyring, { id, provider, workspaceId }, botToken),
    bot_username: withoutSecrets(bot.username),
  });
  try {
    return await asPerson(deps, input, async (trx) => {
      const live = await liveWorkspaceApp(trx, workspaceId, provider);
      if (live === null) return await register(trx, deps, input, { clientId: bot.id, seal });
      if (live.client_id !== bot.id) return { kind: 'bot_changed' };
      await replaceSealed(trx, input, { id: live.id, app: { seal } });
      return await recorded(trx, deps, input, {
        action: 'provider_app.bot_token_replaced',
        id: live.id,
      });
    });
  } catch (err) {
    return refusalOf(err);
  }
}

// The broker remembers which bot the network named, so the app can't pair a token with another bot.
export function botTokens(deps: NetworkDeps) {
  const kept = new Map<string, Checked>();

  function forgetOld(now: number): void {
    for (const [key, { at }] of kept) if (now - at >= KEPT_MS) kept.delete(key);
  }

  return {
    async check(input: BrokerInput<'app.check_bot_token'>, signal: AbortSignal): Promise<Check> {
      holdSecret(input.botToken);
      const entry = checkedEntry(deps, input, 'bot_token');
      const { runtime } = entry;
      if (!isChatRuntime(runtime)) throw new InvalidRequest('the network has no bot');
      try {
        const bot = await runtime.identifyBot(networkContext(deps, entry, signal), input.botToken);
        const at = performance.now();
        forgetOld(at);
        if (kept.size >= MOST_KEPT) kept.clear();
        kept.set(keyOf(input), { bot, at });
        return { result: 'checked' };
      } catch (err) {
        return failureOf(deps, err);
      }
    },
    async save(input: Change): Promise<BrokerAnswer<'app.save_bot_token'>> {
      holdSecret(input.botToken);
      checkedEntry(deps, input, 'bot_token');
      forgetOld(performance.now());
      const checked = kept.get(keyOf(input));
      if (checked === undefined) return { kind: 'not_checked' };
      return await save(deps, input, checked.bot);
    },
  };
}
