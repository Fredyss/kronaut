import * as z from 'zod';
import type { RequestContext } from '../../../base/http/request.ts';
import { MediaError } from '../errors.ts';
import type { AssetTarget } from '../media-audit.ts';
import { internalId } from '../routes.ts';

export const ASSET_PATH = '/v1/workspaces/:workspaceId/media/:mediaId';
export const ASSET_PARAMS = z.object({ workspaceId: z.string(), mediaId: z.string() });

export function readable(ctx: RequestContext, workspaceId: string): void {
  // Media carries no brand, location or account, so a scoped read has nothing to filter on.
  ctx
    .readScope('media:read', workspaceId)
    .refuse(() => new MediaError('forbidden', 'media is not available to restricted principals'));
}

export function assetTarget(params: z.output<typeof ASSET_PARAMS>): AssetTarget {
  const workspaceId = internalId('workspace', params.workspaceId);
  return { workspaceId, mediaId: internalId('media', params.mediaId) };
}
