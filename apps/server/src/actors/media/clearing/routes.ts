import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { writeResourceAudit } from '../../../access/audit/write.ts';
import { pathId } from '../../../base/http/params.ts';
import { requireRecentReauth } from '../../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import {
  changeDays,
  confirmClearing,
} from '../../../records/original-availability/clearing-settings.ts';
import {
  ClearingSchema,
  ClearingSettingsSchema,
  clearingOverview,
  clearingSettings,
  DAYS_MAX,
  HELD_MAX,
} from './overview.ts';

const Days = z.number().int().min(1).max(DAYS_MAX).nullable();
const PATH = '/v1/workspaces/:workspaceId/media-clearing';
const WorkspaceParams = z.object({ workspaceId: z.string() });
const REAUTH = 'Needs a password confirmed within the last 10 minutes (403 reauth_required)';

const clearingGetRoute = defineRoute({
  id: 'media_clearing.get',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  response: ClearingSchema,
  summary: 'Read whether published videos are deleted',
  description: `clearAfterDays is null while nothing is deleted. stored is what the files of all videos take. clearable is what nothing needs any more: these files are deleted once the days are over, or would be if the setting were on. held is the rest, by the first reason that fits, with at most ${HELD_MAX} videos each, the newest first. nextClearsOn is when the next file is deleted at the earliest. publishingPaused says that publishing is paused on the whole server, and then no wait begins and nothing is deleted. needsConfirmation says that nothing is deleted after a restore until someone confirms it. Owners and admins only.`,
  tags: ['media'],
});

const clearingUpdateRoute = defineRoute({
  id: 'media_clearing.update',
  method: 'PATCH',
  path: PATH,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  body: z.strictObject({ clearAfterDays: Days, expectedDays: Days.optional() }),
  response: ClearingSettingsSchema,
  idempotency: true,
  summary: 'Change whether published videos are deleted',
  description: `From 1 to ${DAYS_MAX} days after everything that uses a video is published, its file is deleted for good; the thumbnail, the posts and their links stay. null turns this off. Turning it on starts every wait from the beginning, and after any change nothing is deleted for 24 hours. expectedDays is the clearAfterDays that the caller read: when it is a different one by now, and not already the wanted one, nothing changes and the answer is 409 version_conflict. ${REAUTH}, unless the request only turns it off. Owners and admins only.`,
  tags: ['media'],
});

const clearingConfirmRoute = defineRoute({
  id: 'media_clearing.confirm',
  method: 'POST',
  path: `${PATH}/confirm`,
  auth: 'session',
  action: 'settings:write',
  params: WorkspaceParams,
  response: ClearingSettingsSchema,
  idempotency: true,
  summary: 'Go on deleting published videos after a restore',
  description: `A backup doesn't know which videos were kept or whether the setting was turned off after it was made. So nothing is deleted until someone confirms it, and then every wait starts from the beginning. ${REAUTH}. Owners and admins only.`,
  tags: ['media'],
});

async function audit(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  change: { readonly action: string; readonly args: Record<string, unknown> },
): Promise<void> {
  const resource = { resourceKind: 'workspace', resourceId: workspaceId };
  await writeResourceAudit(trx, ctx, { workspaceId, ...resource, ...change });
}

export function clearingRoutes(): BoundRoute[] {
  return [
    bindRoute(clearingGetRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      return { body: await ctx.tenant((trx) => clearingOverview(trx, workspaceId)) };
    }),
    bindRoute(clearingUpdateRoute, async ({ params, body }, ctx) => {
      const { clearAfterDays, expectedDays } = body;
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      if (clearAfterDays !== null) requireRecentReauth(ctx);
      const settings = await ctx.tenant(async (trx) => {
        if (await changeDays(trx, workspaceId, clearAfterDays, expectedDays)) {
          const args = { clear_after_days: clearAfterDays };
          await audit(trx, ctx, workspaceId, { action: 'media_clearing.updated', args });
        }
        return await clearingSettings(trx, workspaceId);
      });
      return { body: settings };
    }),
    bindRoute(clearingConfirmRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      requireRecentReauth(ctx);
      const body = await ctx.tenant(async (trx) => {
        if (await confirmClearing(trx, workspaceId)) {
          await audit(trx, ctx, workspaceId, { action: 'media_clearing.confirmed', args: {} });
        }
        return await clearingSettings(trx, workspaceId);
      });
      return { body };
    }),
  ];
}
