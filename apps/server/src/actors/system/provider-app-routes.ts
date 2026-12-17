import { defineRoute } from '@kronaut/contract';
import { SETUP_CAVEAT_KINDS } from '@kronaut/core';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { requireSession } from '../../identity/auth/events.ts';
import { requireInstanceAdmin } from './instance-admin.ts';
import { type ProviderAppSources, providerEntries } from './provider-app-entries.ts';
import { INSTANCE_APP_STATUSES, instanceAppStatuses } from './provider-app-state.ts';

const ProviderAppsSchema = z.object({
  providers: z.array(
    z.object({
      provider: z.string(),
      instanceApp: z.enum(INSTANCE_APP_STATUSES),
      workspaceApps: z.boolean(),
      callbackUrl: z.string().nullable(),
      deauthorizeUrl: z.string().nullable(),
      deletionUrl: z.string().nullable(),
      scopes: z.array(z.string()).nullable(),
      setupCaveats: z.array(z.object({ kind: z.enum(SETUP_CAVEAT_KINDS), checked: z.iso.date() })),
      command: z.string(),
    }),
  ),
});

const systemProviderAppsRoute = defineRoute({
  id: 'system.provider_apps',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/system/provider-apps',
  auth: 'session',
  action: 'instance:read',
  params: z.object({ workspaceId: z.string() }),
  response: ProviderAppsSchema,
  summary: 'Read the provider app setup state',
  description:
    'Instance-wide: only for a session whose email is listed in KRONAUT_INSTANCE_ADMINS and who is an owner or admin of the workspace; never an API key. One entry per provider that takes a registered app, sorted by id. instanceApp is the best status over the instance apps (active, then misconfigured, then disabled), or none. callbackUrl, scopes, setupCaveats and command prefill the setup guide. callbackUrl is null when the provider reads the redirect URI from the client metadata document this server publishes, so there is nothing to register. deauthorizeUrl and deletionUrl are the callbacks a Meta app is set up with, and null for every other provider. Never returns a client id or secret.',
  tags: ['system'],
});

export interface ProviderAppRouteDeps extends ProviderAppSources {
  readonly instanceAdmins: readonly string[];
}

export function systemProviderAppRoutes(deps: ProviderAppRouteDeps): BoundRoute[] {
  return [
    bindRoute(systemProviderAppsRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('instance:read', { workspaceId });
      const { userId } = requireSession(ctx);
      const statuses = await ctx.tenant(async (trx) => {
        await requireInstanceAdmin(trx, userId, deps.instanceAdmins);
        return await instanceAppStatuses(trx);
      });
      return { body: { providers: providerEntries(deps, statuses) } };
    }),
  ];
}
