import { defineRoute } from '@kronaut/contract';
import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { askForPerson } from '../../base/broker/ask.ts';
import { HttpError } from '../../base/http/errors.ts';
import { bindRoute } from '../../base/http/request.ts';
import { enqueueRevoke } from '../../infrastructure/jobs/jobs.ts';
import type { ChannelRouteDeps } from './deps.ts';

const channelDisconnectRoute = defineRoute({
  id: 'channels.disconnect',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/channels/:channelId/disconnect',
  auth: 'session',
  action: 'channels:disconnect',
  params: z.object({ workspaceId: z.string(), channelId: z.string() }),
  response: z.undefined(),
  status: 204,
  idempotency: false,
  summary: 'Disconnect a channel',
  description:
    'The channel stops publishing; due posts to it are blocked. Where the network supports it, its access token is revoked there; its stored credentials are purged after 30 days. Connecting the same account again restores it. Owners and admins only.',
  tags: ['channels'],
});

interface Channel {
  readonly workspaceId: string;
  readonly accountId: string;
}

const LOST_ANSWER_SECONDS = 60;

// Queued before the disconnect, so a lost answer can't leave the network's grant in place. The job does nothing for a
// channel that is still connected when it runs. True when a job was queued.
async function queueRevoke(
  trx: TenantDb,
  { providers }: ChannelRouteDeps,
  { workspaceId, accountId }: Channel,
): Promise<boolean> {
  const account = await trx
    .selectFrom('social_accounts')
    .select(['provider', 'status'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirst();
  if (account === undefined) throw new HttpError('not_found', 'Not found.');
  if (account.status === 'disconnected') return false;
  if (providers.get(account.provider)?.runtime.revoke === undefined) return false;
  await enqueueRevoke(trx, { workspaceId, accountId }, LOST_ANSWER_SECONDS);
  return true;
}

export function bindDisconnect(deps: ChannelRouteDeps) {
  return bindRoute(channelDisconnectRoute, async ({ params }, ctx) => {
    const workspaceId = decodePublicId('workspace', params.workspaceId);
    if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
    ctx.authorize('channels:disconnect', { workspaceId });
    if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
    const accountId = decodePublicId('socialAccount', params.channelId);
    if (accountId === null) throw new HttpError('not_found', 'Not found.');
    const channel = { workspaceId, accountId };
    const who = { userId: ctx.session.userId, requestId: ctx.requestId };
    const queued = await ctx.tenant((trx) => queueRevoke(trx, deps, channel));
    const { result } = await askForPerson(ctx, deps.broker, 'channel.disconnect', {
      ...channel,
      who,
    });
    if (result === 'not_found') throw new HttpError('not_found', 'Not found.');
    // Now, not in a minute: a reconnect in between would keep the old token alive or lose the new one with it.
    // 'read', because the channel is disconnected already, whatever happened to the person's rights since.
    if (queued && result === 'disconnected') {
      await ctx.tenant((trx) => enqueueRevoke(trx, channel, 0), 'read');
    }
    return { body: undefined };
  });
}
