import { randomUUID } from 'node:crypto';
import { byKind, isChatRuntime, isProviderFailure } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import {
  liveWorkspaceApp,
  type WorkspaceAppRow,
  workspaceAppById,
} from '../../access/channels/workspace-apps/store.ts';
import {
  type AppShape,
  takesWorkspaceApp,
} from '../../access/channels/workspace-apps/workspace-app-shape.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import { holdSecret, withoutSecrets } from '../../base/broker/secrets.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { clientIdValid } from '../../base/providers/registration.ts';
import {
  type SealedAppSecret,
  type SealedBotToken,
  sealWorkspaceAppSecret,
  sealWorkspaceBotToken,
} from '../../infrastructure/credentials/credential-store.ts';
import { type ChannelDeps, networkContext } from './deps.ts';

const UNIQUE_VIOLATION = '23505';
const ACTIVE_INDEX = 'ux_provider_apps_workspace_active';

type Asked = BrokerInput<'app.disable'>;
type Refusal = { readonly kind: 'exists' | 'client_id_taken' };

interface NewApp {
  readonly clientId: string;
  seal(id: string): SealedAppSecret | (SealedBotToken & { readonly bot_username: string });
}

function checkedEntry(deps: ChannelDeps, { provider }: Asked, shape: AppShape): ProviderEntry {
  const entry = deps.providers.get(provider);
  if (entry === undefined || !takesWorkspaceApp(entry, shape)) {
    throw new InvalidRequest('the network takes no such app from a workspace');
  }
  return entry;
}

function asPerson<T>({ db }: ChannelDeps, asked: Asked, run: (trx: TenantDb) => Promise<T>) {
  return db.withTenant(asked.workspaceId, { kind: 'user', id: asked.who.userId }, run);
}

// Only the network and the client id are recorded, never the secret.
async function audit(
  trx: TenantDb,
  { logger }: ChannelDeps,
  { workspaceId, who }: Asked,
  { action, app }: { readonly action: string; readonly app: WorkspaceAppRow },
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      actor_kind: 'user',
      actor_id: who.userId,
      surface: 'ui',
      action,
      resource_kind: 'provider_app',
      resource_id: app.id,
      outcome: 'ok',
      args_summary: JSON.stringify({ provider: app.provider, client_id: app.client_id }),
      correlation_id: randomUUID(),
      request_id: who.requestId,
    })
    .execute();
  logger.info(
    { providerAppId: app.id, provider: app.provider, action },
    'workspace provider app changed',
  );
}

function refusalOf(err: unknown): Refusal {
  if (typeof err !== 'object' || err === null) throw err;
  const { code, constraint } = err as { code?: unknown; constraint?: unknown };
  if (code !== UNIQUE_VIOLATION) throw err;
  return { kind: constraint === ACTIVE_INDEX ? 'exists' : 'client_id_taken' };
}

// The client id is unique across the instance, so registering it again after a disable revives that row.
async function storeApp(trx: TenantDb, asked: Asked, app: NewApp): Promise<string> {
  const { workspaceId, provider } = asked;
  const disabled = await trx
    .selectFrom('provider_apps')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('provider', '=', provider)
    .where('instance_host', '=', '')
    .where('client_id', '=', app.clientId)
    .where('status', '=', 'disabled')
    .forUpdate()
    .executeTakeFirst();
  if (disabled !== undefined) {
    await replaceSealed(trx, asked, { id: disabled.id, app });
    return disabled.id;
  }
  const id = randomUUID();
  await trx
    .insertInto('provider_apps')
    .values({ id, provider, client_id: app.clientId, workspace_id: workspaceId, ...app.seal(id) })
    .execute();
  return id;
}

async function replaceSealed(
  trx: TenantDb,
  { workspaceId }: Asked,
  { id, app }: { readonly id: string; readonly app: Pick<NewApp, 'seal'> },
): Promise<void> {
  await trx
    .updateTable('provider_apps')
    .set({ ...app.seal(id), status: 'active' })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .execute();
}

async function recorded(
  trx: TenantDb,
  deps: ChannelDeps,
  asked: Asked,
  { action, id }: { readonly action: string; readonly id: string },
): Promise<{ readonly kind: 'saved'; readonly appId: string }> {
  await audit(trx, deps, asked, {
    action,
    app: await workspaceAppById(trx, asked.workspaceId, id),
  });
  return { kind: 'saved', appId: id };
}

async function register(trx: TenantDb, deps: ChannelDeps, asked: Asked, app: NewApp) {
  const id = await storeApp(trx, asked, app);
  return await recorded(trx, deps, asked, { action: 'provider_app.registered', id });
}

export async function registerApp(
  deps: ChannelDeps,
  input: BrokerInput<'app.register'>,
): Promise<BrokerAnswer<'app.register'>> {
  const { workspaceId, provider, clientId, clientSecret } = input;
  holdSecret(clientSecret);
  checkedEntry(deps, input, 'client_secret');
  if (!clientIdValid(provider, clientId)) {
    throw new InvalidRequest('the client id does not fit the network');
  }
  const seal = (id: string) =>
    sealWorkspaceAppSecret(deps.keyring, { id, provider, workspaceId }, clientSecret);
  try {
    return await asPerson(deps, input, async (trx) => {
      if ((await liveWorkspaceApp(trx, workspaceId, provider)) !== null) return { kind: 'exists' };
      return await register(trx, deps, input, { clientId, seal });
    });
  } catch (err) {
    return refusalOf(err);
  }
}

export async function replaceSecret(
  deps: ChannelDeps,
  input: BrokerInput<'app.replace_secret'>,
): Promise<BrokerAnswer<'app.replace_secret'>> {
  const { workspaceId, provider, clientSecret } = input;
  holdSecret(clientSecret);
  checkedEntry(deps, input, 'client_secret');
  const seal = (id: string) =>
    sealWorkspaceAppSecret(deps.keyring, { id, provider, workspaceId }, clientSecret);
  return await asPerson(deps, input, async (trx) => {
    const live = await liveWorkspaceApp(trx, workspaceId, provider);
    if (live === null) return { kind: 'not_found' };
    await replaceSealed(trx, input, { id: live.id, app: { seal } });
    return await recorded(trx, deps, input, {
      action: 'provider_app.secret_replaced',
      id: live.id,
    });
  });
}

type BotFailure = { readonly kind: 'refused' | 'unreachable' };

async function identify(
  deps: ChannelDeps,
  { entry, token }: { readonly entry: ProviderEntry; readonly token: string },
  signal: AbortSignal,
) {
  const { runtime } = entry;
  if (!isChatRuntime(runtime)) throw new InvalidRequest('the network has no bot');
  try {
    const bot = await runtime.identifyBot(networkContext(deps, entry, signal), token);
    return { kind: 'bot', bot } as const;
  } catch (err) {
    if (!isProviderFailure(err)) throw err;
    deps.logger.warn({ kind: err.error.kind }, 'bot token check failed');
    const refused = (): BotFailure => ({ kind: 'refused' });
    const unreachable = (): BotFailure => ({ kind: 'unreachable' });
    return byKind<BotFailure>(err.error, {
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
}

// A new token for the same bot keeps the row. Another bot is refused: the channels made the old one their admin.
export async function setBotToken(
  deps: ChannelDeps,
  input: BrokerInput<'app.set_bot_token'>,
  signal: AbortSignal,
): Promise<BrokerAnswer<'app.set_bot_token'>> {
  const { workspaceId, provider, botToken: token } = input;
  holdSecret(token);
  const entry = checkedEntry(deps, input, 'bot_token');
  const identified = await identify(deps, { entry, token }, signal);
  if (identified.kind !== 'bot') return identified;
  const { bot } = identified;
  const seal = (id: string) => ({
    ...sealWorkspaceBotToken(deps.keyring, { id, provider, workspaceId }, token),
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

export async function disableApp(
  deps: ChannelDeps,
  input: BrokerInput<'app.disable'>,
): Promise<BrokerAnswer<'app.disable'>> {
  const { workspaceId, provider } = input;
  checkedEntry(deps, input, 'any');
  return await asPerson(deps, input, async (trx) => {
    const app = await liveWorkspaceApp(trx, workspaceId, provider);
    if (app === null) return { kind: 'not_found' };
    await trx
      .updateTable('provider_apps')
      .set({ status: 'disabled' })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', app.id)
      .execute();
    await audit(trx, deps, input, { action: 'provider_app.disabled', app });
    return { kind: 'disabled' };
  });
}
