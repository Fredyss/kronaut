import { defineRoute } from '@kronaut/contract';
import {
  authorize,
  byKind,
  type ConnectedAccount,
  encodePublicId,
  isProviderFailure,
  MAX_CONNECT_ACCOUNTS,
  type ProviderApp,
  type ProviderFailure,
  type ProviderState,
  TOO_MANY_ACCOUNTS,
  type UserPrincipal,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { constantTimeEqual } from '../../base/crypto/crypto.ts';
import {
  type Bound,
  bindUser,
  bindUserForWrite,
  sessionOpen,
} from '../../base/http/caller/principal.ts';
import { bindRoute, type RequestContext } from '../../base/http/request.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import {
  findSession,
  SESSION_COOKIE,
  type SessionRecord,
  sessionActive,
} from '../../identity/auth/session.ts';
import { persistConnections } from './connect.ts';
import { ConnectFailure, loggable, providerReason } from './connect-failure.ts';
import {
  type ChannelRouteDeps,
  loadApp,
  oauthEntry,
  providerContext,
  redirectUri,
} from './deps.ts';
import { markAppMisconfigured } from './instance-apps.ts';
import {
  consumePending,
  openPending,
  type PendingRecord,
  sha256Hex,
  stateKey,
} from './pending/pending-connect.ts';
import { offerSelection } from './selection/pending.ts';

const connectCallbackRoute = defineRoute({
  id: 'channels.connect_callback',
  method: 'GET',
  path: '/v1/oauth/:provider/callback',
  auth: 'public',
  action: null,
  params: z.object({ provider: z.string() }),
  query: z.looseObject({}),
  response: z.undefined(),
  status: 303,
  summary: 'Finish connecting a channel after the provider redirects back',
  tags: ['channels'],
});

interface Claimed {
  readonly params: Record<string, string>;
  readonly kvKey: string;
  readonly record: PendingRecord;
}

interface ProviderFinish {
  readonly entry: ProviderEntry;
  readonly appId: string;
  readonly workspaceId: string;
  readonly app: ProviderApp;
  readonly provider: string;
  readonly pending: ProviderState;
  readonly params: Record<string, string>;
}

interface Connected {
  readonly session: SessionRecord;
  readonly record: PendingRecord;
  readonly entry: ProviderEntry;
  readonly accounts: readonly ConnectedAccount<unknown>[];
}

function stringParams(query: Readonly<Record<string, unknown>>): Record<string, string> | null {
  const params: Record<string, string> = {};
  for (const [name, value] of Object.entries(query)) {
    if (typeof value !== 'string') return null;
    params[name] = value;
  }
  return params;
}

type Finished =
  | { readonly kind: 'connected'; readonly ids: readonly string[] }
  | { readonly kind: 'pick'; readonly selectionId: string };

function publicAccountId(id: string): string {
  return encodePublicId('socialAccount', id);
}

function channelsUrl(deps: ChannelRouteDeps, name: 'connected' | 'error' | 'pick', value: string) {
  const url = new URL('/channels', deps.publicBaseUrl);
  url.searchParams.set(name, value);
  return url.toString();
}

async function claim(
  deps: ChannelRouteDeps,
  provider: string,
  query: Readonly<Record<string, unknown>>,
): Promise<Claimed> {
  const params = stringParams(query);
  const state = params?.state;
  if (params === null || state === undefined) throw new ConnectFailure('state_invalid');
  const kvKey = stateKey(state);
  const record = await consumePending(deps.db, kvKey);
  if (record === null || record.provider !== provider) {
    throw new ConnectFailure('state_invalid');
  }
  return { params, kvKey, record };
}

function requireConnect(
  bound: Bound<UserPrincipal> | null,
  workspaceId: string,
  now: RequestContext['now'],
): void {
  if (bound === null) throw new ConnectFailure('forbidden');
  const { principal, accessScope } = bound;
  const scopeInput = accessScope === undefined ? {} : { accessScope };
  const decision = authorize(
    principal,
    'channels:connect',
    { workspaceId },
    { now, ...scopeInput },
  );
  if (decision.kind !== 'allow' && decision.kind !== 'allow_scoped') {
    throw new ConnectFailure('forbidden');
  }
}

async function checkCaller(
  deps: ChannelRouteDeps,
  record: PendingRecord,
  ctx: RequestContext,
): Promise<SessionRecord> {
  const token = ctx.cookie(SESSION_COOKIE);
  const session = token === undefined ? null : await findSession(deps.db, deps.keys.session, token);
  if (
    session === null ||
    !sessionActive(session, ctx.now) ||
    session.userId !== record.user_id ||
    !constantTimeEqual(Buffer.from(sha256Hex(session.sessionId)), Buffer.from(record.session_hash))
  ) {
    throw new ConnectFailure('session_mismatch');
  }

  const bound = await bindUser(deps.db, record.workspace_id, session);
  requireConnect(bound, record.workspace_id, ctx.now);
  return session;
}

async function finishFailure(
  deps: ChannelRouteDeps,
  app: { readonly appId: string; readonly workspaceId: string; readonly requestId: string },
  err: ProviderFailure,
): Promise<ConnectFailure> {
  const failed = async () => new ConnectFailure('provider_error', providerReason(err));
  return await byKind<Promise<ConnectFailure>>(err.error, {
    permanent: async ({ code }) =>
      code === TOO_MANY_ACCOUNTS ? new ConnectFailure('too_many_accounts') : failed(),
    app_config: async ({ code }) => {
      await markAppMisconfigured(deps.db, { ...app, code });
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

async function connectFinish(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  input: ProviderFinish,
): Promise<readonly ConnectedAccount<unknown>[]> {
  const { entry, appId, workspaceId, app, provider, pending, params } = input;
  try {
    return await entry.runtime.connectFinish(providerContext(deps, entry, ctx), {
      app,
      redirectUri: redirectUri(deps, provider),
      pending,
      params,
    });
  } catch (err) {
    if (isProviderFailure(err)) {
      throw await finishFailure(deps, { appId, workspaceId, requestId: ctx.requestId }, err);
    }
    const errorName = loggable(err instanceof Error ? err.name : typeof err);
    ctx.logger.error({ errorName }, 'channel connect finish threw');
    throw new ConnectFailure('provider_error', providerReason(err));
  }
}

async function saveAsCaller<T>(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  { session, record }: Pick<Connected, 'session' | 'record'>,
  save: (trx: TenantDb) => Promise<T>,
): Promise<T> {
  const { workspace_id: workspaceId, user_id: id } = record;
  try {
    return await deps.db.withTenant(workspaceId, { kind: 'user', id }, async (trx) => {
      const open = await sessionOpen(trx, session.sessionId);
      if (!open) throw new ConnectFailure('session_mismatch');
      requireConnect(await bindUserForWrite(trx, workspaceId, session), workspaceId, ctx.now);
      return await save(trx);
    });
  } catch (err) {
    if (err instanceof ConnectFailure) throw err;
    ctx.logger.error({ err }, 'channel connect could not be saved');
    throw new ConnectFailure('server_error');
  }
}

function saveConnections(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  connected: Connected,
): Promise<string[]> {
  const { record, entry, accounts } = connected;
  const target = {
    workspaceId: record.workspace_id,
    userId: record.user_id,
    provider: entry.manifest.id,
    providerAppId: record.provider_app_id,
    clientKeyId: record.client_key_id,
    credentialKind: entry.manifest.auth.kind,
    requestId: ctx.requestId,
  };
  return saveAsCaller(deps, ctx, connected, (trx) =>
    persistConnections(trx, deps.keyring, target, accounts),
  );
}

async function finish(
  deps: ChannelRouteDeps,
  provider: string,
  query: Readonly<Record<string, unknown>>,
  ctx: RequestContext,
): Promise<Finished> {
  const { params, kvKey, record } = await claim(deps, provider, query);
  const session = await checkCaller(deps, record, ctx);

  const pending = openPending(deps.keys.oauthPending, kvKey, record.pending);
  if (pending === null) throw new ConnectFailure('state_invalid');

  if (params.error !== undefined) {
    throw new ConnectFailure(
      params.error === 'access_denied' ? 'provider_denied' : 'provider_error',
      { callbackError: loggable(params.error) },
    );
  }
  const entry = oauthEntry(deps.providers, provider);
  if (entry === undefined) throw new ConnectFailure('provider_error');
  const app = await loadApp(
    deps,
    { appId: record.provider_app_id, workspaceId: record.workspace_id },
    { use: 'bound', keyId: record.client_key_id },
  );
  if (app === null) throw new ConnectFailure('app_config');

  const accounts = await connectFinish(deps, ctx, {
    entry,
    appId: record.provider_app_id,
    workspaceId: record.workspace_id,
    app,
    provider,
    pending,
    params,
  });
  if (accounts.length === 0) throw new ConnectFailure('no_accounts');
  if (entry.manifest.auth.connectPicker === 'kronaut') {
    const selectionId = await saveAsCaller(deps, ctx, { session, record }, (trx) =>
      offerSelection(trx, deps, record, accounts),
    );
    return { kind: 'pick', selectionId };
  }
  if (accounts.length > MAX_CONNECT_ACCOUNTS) throw new ConnectFailure('too_many_accounts');
  const connected = { session, record, entry, accounts };
  return { kind: 'connected', ids: await saveConnections(deps, ctx, connected) };
}

export function bindConnectCallback(deps: ChannelRouteDeps) {
  return bindRoute(connectCallbackRoute, async ({ params, query }, ctx) => {
    let location: string;
    try {
      const finished = await finish(deps, params.provider, query, ctx);
      location =
        finished.kind === 'pick'
          ? channelsUrl(deps, 'pick', finished.selectionId)
          : channelsUrl(deps, 'connected', finished.ids.map(publicAccountId).join(','));
    } catch (err) {
      const code = err instanceof ConnectFailure ? err.code : 'server_error';
      if (!(err instanceof ConnectFailure)) {
        ctx.logger.error({ err }, 'channel connect failed unexpectedly');
      }
      const reason = err instanceof ConnectFailure ? err.reason : {};
      ctx.logger.warn({ ...reason, code }, 'channel connect failed');
      location = channelsUrl(deps, 'error', code);
    }
    return { body: undefined, headers: { location } };
  });
}
