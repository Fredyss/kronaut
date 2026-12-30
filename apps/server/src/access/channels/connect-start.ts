import { defineRoute } from '@kronaut/contract';
import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { askForPerson } from '../../base/broker/ask.ts';
import { HttpError } from '../../base/http/errors.ts';
import { bindRoute, type RequestContext } from '../../base/http/request.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { keepRoute, sha256Hex } from './connect-route.ts';
import { type ChannelRouteDeps, oauthEntry, PROVIDER_ID, redirectUri } from './deps.ts';
import { normalizeInstanceHost } from './instance-host.ts';
import { selectInstanceAppId } from './workspace-apps/store.ts';

const REGISTRATIONS_PER_HOUR = 10;
const REGISTRATION_WINDOW_SECONDS = 60 * 60;
const LOGIN_HINT_MAX = 253;
const INSTANCE_INPUT_MAX = 512;

const connectStartRoute = defineRoute({
  id: 'channels.connect_start',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/channels/connect',
  auth: 'session',
  action: 'channels:connect',
  params: z.object({ workspaceId: z.string() }),
  body: z.object({
    provider: z.string().regex(PROVIDER_ID),
    loginHint: z.string().trim().normalize('NFC').min(1).max(LOGIN_HINT_MAX).optional(),
    instance: z.string().max(INSTANCE_INPUT_MAX).optional(),
  }),
  response: z.object({ authorizationUrl: z.string() }),
  idempotency: false,
  summary: 'Start connecting a channel through the provider',
  tags: ['channels'],
});

function instanceIssue(code: string): HttpError {
  return new HttpError('unprocessable', 'The server address is not usable.', {
    details: [{ path: 'body.instance', code }],
  });
}

function instanceHost(entry: ProviderEntry, instance: string | undefined): string | null {
  const scoped = entry.manifest.auth.instanceScoped === true;
  if (!scoped) {
    if (instance !== undefined) throw instanceIssue('not_supported');
    return null;
  }
  if (instance === undefined || instance.trim() === '') throw instanceIssue('required');
  const host = normalizeInstanceHost(instance);
  if (host === null) throw instanceIssue('invalid');
  return host;
}

type Start = BrokerInput<'channel.connect_start'>;
type Failed = Extract<BrokerAnswer<'channel.connect_start'>, { readonly kind: 'failed' }>;

function startError({ code }: Failed, { instanceHost }: Start): HttpError {
  if (code === 'unreachable') {
    return new HttpError('unavailable', 'The provider could not be reached. Try again later.');
  }
  if (code === 'app_config') {
    return new HttpError('unprocessable', 'The provider is not set up on this server.', {
      details: [{ path: 'body.provider', code: 'app_config' }],
    });
  }
  const path = instanceHost === null ? 'body.loginHint' : 'body.instance';
  return new HttpError('unprocessable', 'The provider could not start a connection.', {
    details: [{ path, code: 'provider_rejected' }],
  });
}

export function registrationBucketKey(workspaceId: string): string {
  return `endpoint:provider_app_register:${workspaceId}`;
}

async function takeRegistration(trx: TenantDb, workspaceId: string): Promise<void> {
  const taken = await takeWindowQuota(trx, {
    key: registrationBucketKey(workspaceId),
    capacity: REGISTRATIONS_PER_HOUR,
    windowSeconds: REGISTRATION_WINDOW_SECONDS,
  });
  if (!taken) {
    throw new HttpError('rate_limited', 'Too many servers were set up recently. Try again later.');
  }
}

async function needsRegistration(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  { provider, instanceHost }: Start,
): Promise<boolean> {
  if (instanceHost === null) return false;
  const app = { provider, instanceHost, redirectUri: redirectUri(deps, provider, instanceHost) };
  return (await ctx.tenant((trx) => selectInstanceAppId(trx, app))) === null;
}

// The broker can find that the app went missing since the look here, so it may ask for the token after all.
async function startThroughBroker(deps: ChannelRouteDeps, ctx: RequestContext, start: Start) {
  const ask = (mayRegister: boolean) =>
    askForPerson(ctx, deps.broker, 'channel.connect_start', { ...start, mayRegister });
  const register = async () => {
    await ctx.tenant((trx) => takeRegistration(trx, start.workspaceId));
    return await ask(true);
  };
  if (await needsRegistration(deps, ctx, start)) return await register();
  const answer = await ask(false);
  return answer.kind === 'registration_needed' ? await register() : answer;
}

export function bindConnectStart(deps: ChannelRouteDeps) {
  return bindRoute(connectStartRoute, async ({ params, body }, ctx) => {
    const workspaceId = decodePublicId('workspace', params.workspaceId);
    if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
    ctx.authorize('channels:connect', { workspaceId });
    if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
    const { userId, sessionId } = ctx.session;
    const entry = oauthEntry(deps.providers, body.provider);
    if (entry === undefined) throw new HttpError('not_found', 'Not found.');
    const start = {
      workspaceId,
      provider: body.provider,
      instanceHost: instanceHost(entry, body.instance),
      loginHint: body.loginHint ?? null,
      mayRegister: false,
      sessionHash: sha256Hex(sessionId),
      who: { userId, requestId: ctx.requestId },
    };
    const answer = await startThroughBroker(deps, ctx, start);
    if (answer.kind === 'registration_needed') throw new Error('the broker refused a taken token');
    if (answer.kind === 'failed') throw startError(answer, start);
    await ctx.tenant((trx) => keepRoute(trx, answer.stateHash, workspaceId));
    return { body: { authorizationUrl: answer.authorizationUrl } };
  });
}
