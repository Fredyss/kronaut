import { type ConnectPath, decodePublicId } from '@kronaut/core';
import { HttpError } from '../../base/http/errors.ts';
import { grantLacks, hidesGroups } from '../../base/http/grant-scopes.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { bindBrand } from './brand.ts';
import { bindConnectChat } from './chat/connect-chat.ts';
import { connectCallbackRoutes } from './connect-callback.ts';
import { bindConnectStart } from './connect-start.ts';
import { type ChannelRouteDeps, SYSTEM } from './deps.ts';
import { bindDisconnect } from './disconnect-routes.ts';
import {
  type ConnectableProvider,
  channelListRoute,
  channelProvidersRoute,
  connectOptions,
  listChannels,
} from './list.ts';
import { bindLiveOptions } from './live/live-options.ts';
import { bindPublicDocument } from './public-document.ts';
import { readyProviders } from './ready/ready-providers.ts';
import { selectionRoutes } from './selection/selection-routes.ts';
import { bindShortenLinks } from './shorten-links.ts';
import { bindSignature } from './signature.ts';
import { botTokenRoutes } from './workspace-apps/bot-token-routes.ts';
import { workspaceAppRoutes } from './workspace-apps/workspace-app-routes.ts';

export type { ChannelRouteDeps } from './deps.ts';

function bindList(deps: ChannelRouteDeps) {
  return bindRoute(channelListRoute, async ({ params }, ctx) => {
    const workspaceId = decodePublicId('workspace', params.workspaceId);
    if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
    const scope = ctx.readScope('channels:read', workspaceId).filter();
    const options = {
      scope,
      hideSignatures: grantLacks(ctx.principal, 'posts:read'),
      hideGroups: hidesGroups(ctx.principal),
    };
    const items = await ctx.tenant((trx) =>
      listChannels(trx, workspaceId, deps.providers, options),
    );
    return { body: { items } };
  });
}

function bindConnectable(deps: ChannelRouteDeps) {
  return bindRoute(channelProvidersRoute, async ({ params }, ctx) => {
    const workspaceId = decodePublicId('workspace', params.workspaceId);
    if (workspaceId === null) throw new HttpError('not_found', 'Not found.');
    ctx.authorize('channels:connect', { workspaceId });
    const ready = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      readyProviders(trx, deps.providers, workspaceId),
    );
    const items: ConnectableProvider[] = [];
    const connectPaths: Record<string, ConnectPath> = {};
    for (const { manifest } of deps.providers.list()) {
      const { state } = manifest.availability;
      if (state === 'unavailable') continue;
      connectPaths[manifest.id] = manifest.auth.connect;
      if (!ready.has(manifest.id)) continue;
      items.push({ id: manifest.id, availability: state, ...connectOptions(manifest) });
    }
    items.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return { body: { items, connectPaths } };
  });
}

export function channelRoutes(deps: ChannelRouteDeps): BoundRoute[] {
  return [
    bindConnectStart(deps),
    ...connectCallbackRoutes(deps),
    bindConnectChat(deps),
    bindPublicDocument(deps),
    bindList(deps),
    bindConnectable(deps),
    bindDisconnect(deps),
    bindLiveOptions(deps),
    bindSignature(),
    bindShortenLinks(),
    bindBrand(deps.onBrandMoved),
    ...selectionRoutes(deps),
    ...workspaceAppRoutes(deps),
    ...botTokenRoutes(deps),
  ];
}
