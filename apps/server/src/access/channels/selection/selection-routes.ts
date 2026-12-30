import { defineRoute } from '@kronaut/contract';
import { decodePublicId, encodePublicId, MAX_CONNECT_ACCOUNTS } from '@kronaut/core';
import * as z from 'zod';
import type { BrokerInput } from '../../../base/broker/actions.ts';
import { askForPerson } from '../../../base/broker/ask.ts';
import { MAX_CONNECT_CANDIDATES } from '../../../base/broker/channel-actions.ts';
import { HttpError } from '../../../base/http/errors.ts';
import {
  type BoundRoute,
  bindPreparedRoute,
  bindRoute,
  type RequestContext,
} from '../../../base/http/request.ts';
import type { ChannelRouteDeps } from '../deps.ts';

const SELECTION_ID = /^[A-Za-z0-9_-]{43}$/;
const params = z.object({ workspaceId: z.string(), selectionId: z.string() });
const PATH = '/v1/workspaces/:workspaceId/channels/selections/:selectionId';

const selectionReadRoute = defineRoute({
  id: 'channels.selection_read',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'channels:connect',
  params,
  response: z.object({
    provider: z.string(),
    items: z.array(
      z.object({ id: z.string(), displayName: z.string(), handle: z.string().nullable() }),
    ),
  }),
  summary: 'List the accounts a connect offers to pick from',
  description:
    'For a network whose own dialog cannot pick the channels, the connect lists them here for 15 minutes. Only the person who connected sees them.',
  tags: ['channels'],
});

const selectionConfirmRoute = defineRoute({
  id: 'channels.selection_confirm',
  method: 'POST',
  path: `${PATH}/confirm`,
  auth: 'session',
  action: 'channels:connect',
  params,
  body: z.object({
    accounts: z.array(z.string().min(1).max(256)).min(1).max(MAX_CONNECT_CANDIDATES),
  }),
  response: z.object({ connected: z.array(z.string()) }),
  summary: 'Connect the picked accounts',
  description: `Connects the picked accounts as channels, at most ${MAX_CONNECT_ACCOUNTS}, and ends the selection.`,
  tags: ['channels'],
});

const selectionCancelRoute = defineRoute({
  id: 'channels.selection_cancel',
  method: 'DELETE',
  path: PATH,
  auth: 'session',
  action: 'channels:connect',
  params,
  response: z.undefined(),
  status: 204,
  summary: 'Discard a selection without connecting anything',
  tags: ['channels'],
});

function expired(): HttpError {
  return new HttpError('not_found', 'The selection expired. Connect again.');
}

function selectionRequest(
  ctx: RequestContext,
  raw: { readonly workspaceId: string; readonly selectionId: string },
): BrokerInput<'channel.connect_candidates'> {
  const workspaceId = decodePublicId('workspace', raw.workspaceId);
  if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
  ctx.authorize('channels:connect', { workspaceId });
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  if (!SELECTION_ID.test(raw.selectionId)) throw expired();
  const who = { userId: ctx.session.userId, requestId: ctx.requestId };
  return { workspaceId, offerId: raw.selectionId, who };
}

function accountsIssue(code: string): HttpError {
  return new HttpError('unprocessable', 'The picked accounts cannot be connected.', {
    details: [{ path: 'body.accounts', code }],
  });
}

function bindRead({ broker }: ChannelRouteDeps) {
  return bindRoute(selectionReadRoute, async ({ params: raw }, ctx) => {
    const offer = selectionRequest(ctx, raw);
    const found = await askForPerson(ctx, broker, 'channel.connect_candidates', offer);
    if (found.kind === 'not_found') throw expired();
    return { body: { provider: found.provider, items: found.items } };
  });
}

function bindConfirm({ broker }: ChannelRouteDeps) {
  return bindPreparedRoute(selectionConfirmRoute, async ({ params: raw, body }, ctx) => {
    const offer = selectionRequest(ctx, raw);
    const accounts = [...new Set(body.accounts)];
    if (accounts.length > MAX_CONNECT_ACCOUNTS) throw accountsIssue('too_many_accounts');
    const picked = await askForPerson(ctx, broker, 'channel.connect_pick', { ...offer, accounts });
    if (picked.kind === 'not_offered') throw accountsIssue('not_offered');
    if (picked.kind !== 'connected') throw expired();
    const connected = picked.accountIds.map((id) => encodePublicId('socialAccount', id));
    return async () => ({ body: { connected } });
  });
}

function bindCancel({ broker }: ChannelRouteDeps) {
  return bindPreparedRoute(selectionCancelRoute, async ({ params: raw }, ctx) => {
    await askForPerson(ctx, broker, 'channel.connect_discard', selectionRequest(ctx, raw));
    return async () => ({ body: undefined });
  });
}

export function selectionRoutes(deps: ChannelRouteDeps): BoundRoute[] {
  return [bindRead(deps), bindConfirm(deps), bindCancel(deps)];
}
