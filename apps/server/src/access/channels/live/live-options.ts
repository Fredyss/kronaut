import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { askBroker } from '../../../base/broker/ask.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { pathId } from '../../../base/http/params.ts';
import { takeToken } from '../../../base/http/rate-limit/token-bucket.ts';
import { bindRoute, type RequestContext } from '../../../base/http/request.ts';
import type { ChannelRouteDeps } from '../deps.ts';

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

function selectChannel(trx: TenantDb, workspaceId: string, accountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select([
      'id',
      'provider',
      (eb) =>
        eb
          .selectFrom('provider_apps')
          .select('review_state')
          .whereRef('provider_apps.id', '=', 'social_accounts.provider_app_id')
          .as('review_state'),
      'provider_account_id',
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

function unreachable(): HttpError {
  return new HttpError('unavailable', "The network can't be reached right now. Try again shortly.");
}

// Says whether the server's app passed its review, which only the database knows.
async function readable(
  trx: TenantDb,
  { providers }: ChannelRouteDeps,
  ctx: RequestContext,
  { workspaceId, accountId }: { readonly workspaceId: string; readonly accountId: string },
): Promise<{ readonly appReviewed: boolean }> {
  const channel = await selectChannel(trx, workspaceId, accountId);
  if (channel === undefined) throw new HttpError('not_found', 'Not found.');
  authorizeChannel(ctx, workspaceId, channel);
  if (providers.get(channel.provider)?.runtime.liveAccountOptions === undefined) {
    throw new HttpError('not_found', 'Not found.');
  }
  await takeRead(trx, channel);
  if (channel.status !== 'active') throw unreachable();
  return { appReviewed: channel.review_state === 'approved' };
}

export function bindLiveOptions(deps: ChannelRouteDeps) {
  return bindRoute(liveOptionsRoute, async ({ params }, ctx) => {
    const workspaceId = pathId('workspace', params.workspaceId);
    const accountId = pathId('socialAccount', params.channelId);
    const target = { workspaceId, accountId };
    const { appReviewed } = await ctx.tenant((trx) => readable(trx, deps, ctx, target));
    const answer = await askBroker(deps.broker, 'channel.live_options', target);
    if (answer.kind === 'unreachable') throw unreachable();
    const { kind: _, ...options } = answer;
    return { body: { appReviewed, ...options } };
  });
}
