import { defineRoute } from '@kronaut/contract';
import { authorize, encodePublicId, type UserPrincipal } from '@kronaut/core';
import * as z from 'zod';
import type { BrokerInput } from '../../base/broker/actions.ts';
import { askForPerson } from '../../base/broker/ask.ts';
import { type Bound, bindUserForWrite, sessionOpen } from '../../base/http/caller/principal.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import {
  findSession,
  SESSION_COOKIE,
  type SessionRecord,
  sessionActive,
} from '../../identity/auth/session.ts';
import { ConnectFailure } from './connect-failure.ts';
import { sha256Hex, takeRoute } from './connect-route.ts';
import { type ChannelRouteDeps, PROVIDER_ID, SYSTEM } from './deps.ts';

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

const connectServerCallbackRoute = defineRoute({
  ...connectCallbackRoute,
  id: 'channels.connect_server_callback',
  path: '/v1/oauth/:provider/callback/:instance',
  params: z.object({ provider: z.string(), instance: z.string().max(253) }),
  summary: 'Finish connecting a channel of a network with many servers',
});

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
  | { readonly kind: 'pick'; readonly offerId: string };

type Connector = Pick<RequestContext, 'tenant'>;

function publicAccountId(id: string): string {
  return encodePublicId('socialAccount', id);
}

function channelsUrl(deps: ChannelRouteDeps, name: 'connected' | 'error' | 'pick', value: string) {
  const url = new URL('/channels', deps.publicBaseUrl);
  url.searchParams.set(name, value);
  return url.toString();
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

// Like a route's own `ctx.tenant`: every transaction reads the session and the rights again, because the network can
// take a minute to answer.
function connector(
  { db }: ChannelRouteDeps,
  workspaceId: string,
  session: SessionRecord,
  now: RequestContext['now'],
): Connector {
  return {
    tenant: async (fn) =>
      await db.withTenant(workspaceId, { kind: 'user', id: session.userId }, async (trx) => {
        if (!(await sessionOpen(trx, session))) throw new ConnectFailure('session_mismatch');
        requireConnect(await bindUserForWrite(trx, workspaceId, session), workspaceId, now);
        return await fn(trx);
      }),
  };
}

async function callerSession(deps: ChannelRouteDeps, ctx: RequestContext): Promise<SessionRecord> {
  const token = ctx.cookie(SESSION_COOKIE);
  const session = token === undefined ? null : await findSession(deps.db, deps.keys.session, token);
  if (session === null || !sessionActive(session, ctx.now)) {
    throw new ConnectFailure('session_mismatch');
  }
  return session;
}

async function connectAll(
  { broker }: ChannelRouteDeps,
  person: Connector,
  offer: Omit<BrokerInput<'channel.connect_pick'>, 'accounts'>,
): Promise<readonly string[]> {
  const picked = await askForPerson(person, broker, 'channel.connect_pick', {
    ...offer,
    accounts: 'all',
  });
  if (picked.kind === 'app_config') throw new ConnectFailure('app_config');
  if (picked.kind !== 'connected') throw new ConnectFailure('state_invalid');
  return picked.accountIds;
}

interface Address {
  readonly provider: string;
  readonly instanceHost: string | null;
}

async function finish(
  deps: ChannelRouteDeps,
  { provider, instanceHost }: Address,
  query: Readonly<Record<string, unknown>>,
  ctx: RequestContext,
): Promise<Finished> {
  const params = stringParams(query);
  const state = params?.state;
  if (params === null || state === undefined || !PROVIDER_ID.test(provider)) {
    throw new ConnectFailure('state_invalid');
  }
  const workspaceId = await deps.db.withActor(SYSTEM, (trx) => takeRoute(trx, state));
  if (workspaceId === null) throw new ConnectFailure('state_invalid');
  const session = await callerSession(deps, ctx);
  const person = connector(deps, workspaceId, session, ctx.now);
  const { userId, sessionId } = session;
  const who = { userId, requestId: ctx.requestId };
  const finished = await askForPerson(person, deps.broker, 'channel.connect_finish', {
    workspaceId,
    provider,
    instanceHost,
    params,
    sessionHash: sha256Hex(sessionId),
    who,
  });
  if (finished.kind === 'failed') throw new ConnectFailure(finished.code, finished.reason);
  const { offerId, choose } = finished;
  if (choose) {
    await person.tenant(async () => undefined);
    return { kind: 'pick', offerId };
  }
  return { kind: 'connected', ids: await connectAll(deps, person, { workspaceId, offerId, who }) };
}

async function locationAfter(
  deps: ChannelRouteDeps,
  address: Address,
  query: Readonly<Record<string, unknown>>,
  ctx: RequestContext,
): Promise<string> {
  try {
    const finished = await finish(deps, address, query, ctx);
    return finished.kind === 'pick'
      ? channelsUrl(deps, 'pick', finished.offerId)
      : channelsUrl(deps, 'connected', finished.ids.map(publicAccountId).join(','));
  } catch (err) {
    const code = err instanceof ConnectFailure ? err.code : 'server_error';
    if (!(err instanceof ConnectFailure)) {
      ctx.logger.error({ err }, 'channel connect failed unexpectedly');
    }
    const reason = err instanceof ConnectFailure ? err.reason : {};
    ctx.logger.warn({ ...reason, code }, 'channel connect failed');
    return channelsUrl(deps, 'error', code);
  }
}

export function connectCallbackRoutes(deps: ChannelRouteDeps): BoundRoute[] {
  return [
    bindRoute(connectCallbackRoute, async ({ params: { provider }, query }, ctx) => {
      const location = await locationAfter(deps, { provider, instanceHost: null }, query, ctx);
      return { body: undefined, headers: { location } };
    }),
    bindRoute(connectServerCallbackRoute, async ({ params, query }, ctx) => {
      const address = { provider: params.provider, instanceHost: params.instance };
      const location = await locationAfter(deps, address, query, ctx);
      return { body: undefined, headers: { location } };
    }),
  ];
}
