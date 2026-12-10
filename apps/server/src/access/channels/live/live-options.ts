import { defineRoute } from '@kronaut/contract';
import { isProviderFailure, type LiveAccountOptions } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { pathId } from '../../../base/http/params.ts';
import { takeToken } from '../../../base/http/rate-limit/token-bucket.ts';
import { bindRoute, type RequestContext } from '../../../base/http/request.ts';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import {
  loadCredential,
  loadProviderApp,
} from '../../../infrastructure/credentials/credential-store.ts';
import { type ChannelRouteDeps, providerContext } from '../deps.ts';

// Panel reads take from their own bucket, so they never starve the publish calls (ADR-0087, ADR-0022).
export const LIVE_OPTIONS_PER_MINUTE = 10;

const OptionSchema = z.object({ value: z.string(), label: z.string() });

const liveOptionsRoute = defineRoute({
  id: 'channels.live_options',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/channels/:channelId/live-options',
  auth: 'session',
  action: 'channels:read',
  params: z.object({ workspaceId: z.string(), channelId: z.string() }),
  response: z.object({
    nickname: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    options: z.record(z.string(), z.array(OptionSchema)),
    disabled: z.array(z.string()),
    maxVideoDurationSec: z.number().nullable(),
    appReviewed: z.boolean(),
  }),
  summary: "Read a channel's options live from the network",
  description: `For a network whose rules ask for the account's options to be read when the post screen opens (ADR-0087): the account name, the choices per consent setting, the settings the account turned off, the longest video it may post, and whether the server's app for the network passed its review (set with the provider-app review command). Names and labels come from the network and are untrusted. At most ${LIVE_OPTIONS_PER_MINUTE} reads a minute per account (429 rate_limited). A network that can't be reached is 503 unavailable; a channel whose network has no live options is 404. Session only.`,
  tags: ['channels'],
});

interface LiveTarget {
  readonly entry: ProviderEntry;
  readonly read: NonNullable<ProviderEntry['runtime']['liveAccountOptions']>;
  readonly input: Parameters<NonNullable<ProviderEntry['runtime']['liveAccountOptions']>>[1];
  readonly appReviewed: boolean;
}

function selectChannel(trx: TenantDb, workspaceId: string, accountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select([
      'id',
      'provider',
      'provider_app_id',
      (eb) =>
        eb
          .selectFrom('provider_apps')
          .select('review_state')
          .whereRef('provider_apps.id', '=', 'social_accounts.provider_app_id')
          .as('review_state'),
      'provider_account_id',
      'handle',
      'status',
      'brand_id',
      'location_id',
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirst();
}

type Channel = NonNullable<Awaited<ReturnType<typeof selectChannel>>>;

function authorizeChannel(ctx: RequestContext, workspaceId: string, channel: Channel): void {
  const unit = {
    ...(channel.brand_id === null ? {} : { brandId: channel.brand_id }),
    ...(channel.location_id === null ? {} : { locationId: channel.location_id }),
    socialAccountId: channel.id,
  };
  ctx.authorize('channels:read', { workspaceId, units: [unit] });
}

async function takeRead(trx: TenantDb, channel: Channel): Promise<void> {
  const key = `account:${channel.provider}:${channel.provider_account_id}:live_options`;
  const taken = await takeToken(trx, { key, perMinute: LIVE_OPTIONS_PER_MINUTE });
  if (!taken.allowed) {
    throw new HttpError('rate_limited', 'Too many reads of this channel. Try again shortly.', {
      retryAfterSeconds: taken.retryAfterSeconds,
    });
  }
}

const UNREACHABLE = "The network can't be reached right now. Try again shortly.";

// A stored credential that no longer parses is a read that can't happen, as the route says, not a server fault.
function parsedCredentials(ctx: RequestContext, entry: ProviderEntry, value: unknown) {
  try {
    return entry.runtime.parseCredentials(value);
  } catch (err) {
    unreachable(ctx, entry, err);
  }
}

// Only the error's name is logged: a parse error can quote the credential it read.
function unreachable(ctx: RequestContext, entry: ProviderEntry, err: unknown): never {
  const reason = isProviderFailure(err)
    ? err.error.kind
    : err instanceof Error
      ? err.name
      : 'unknown';
  const log = isProviderFailure(err) ? ctx.logger.warn : ctx.logger.error;
  log.call(ctx.logger, { provider: entry.manifest.id, reason }, 'live account options read failed');
  throw new HttpError('unavailable', UNREACHABLE);
}

async function liveTarget(
  trx: TenantDb,
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  { workspaceId, accountId }: { readonly workspaceId: string; readonly accountId: string },
): Promise<LiveTarget> {
  const channel = await selectChannel(trx, workspaceId, accountId);
  if (channel === undefined) throw new HttpError('not_found', 'Not found.');
  authorizeChannel(ctx, workspaceId, channel);
  const entry = deps.providers.get(channel.provider);
  const read = entry?.runtime.liveAccountOptions;
  if (entry === undefined || read === undefined) throw new HttpError('not_found', 'Not found.');
  await takeRead(trx, channel);
  const kind = entry.manifest.auth.kind;
  const credential = await loadCredential(trx, deps.keyring, {
    workspaceId,
    socialAccountId: channel.id,
    kind,
  });
  const app = await loadProviderApp(
    trx,
    deps.keyring,
    { id: channel.provider_app_id },
    { publicBaseUrl: deps.publicBaseUrl },
  );
  if (channel.status !== 'active' || credential === null || app?.status !== 'active') {
    throw new HttpError('unavailable', UNREACHABLE);
  }
  const account = {
    providerAccountId: channel.provider_account_id,
    ...(channel.handle === null ? {} : { handle: channel.handle }),
  };
  const credentials = parsedCredentials(ctx, entry, credential.value);
  const appReviewed = channel.review_state === 'approved';
  return { entry, read, input: { app: app.app, account, credentials }, appReviewed };
}

function present(options: LiveAccountOptions, appReviewed: boolean) {
  return {
    appReviewed,
    nickname: options.nickname ?? null,
    avatarUrl: options.avatarUrl ?? null,
    options: Object.fromEntries(
      Object.entries(options.options).map(([key, list]) => [key, list.map((o) => ({ ...o }))]),
    ),
    disabled: [...options.disabled],
    maxVideoDurationSec: options.maxVideoDurationSec ?? null,
  };
}

export function bindLiveOptions(deps: ChannelRouteDeps) {
  return bindRoute(liveOptionsRoute, async ({ params }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const accountId = pathId('socialAccount', params.channelId);
    const target = await ctx.tenant((trx) =>
      liveTarget(trx, deps, ctx, { workspaceId, accountId }),
    );
    try {
      const options = await target.read(providerContext(deps, target.entry, ctx), target.input);
      return { body: present(options, target.appReviewed) };
    } catch (err) {
      unreachable(ctx, target.entry, err);
    }
  });
}
