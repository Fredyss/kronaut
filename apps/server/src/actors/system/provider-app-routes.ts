import { defineRoute } from '@kronaut/contract';
import { SETUP_CAVEAT_KINDS } from '@kronaut/core';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { registerCommandLine, registrationShape } from '../../base/providers/registration.ts';
import { requireSession } from '../../identity/auth/events.ts';
import {
  INSTANCE_APP_STATUSES,
  type InstanceAppStatus,
  instanceAppStatuses,
} from './provider-app-state.ts';
import { requireInstanceAdmin } from './routes.ts';

const ProviderAppsSchema = z.object({
  providers: z.array(
    z.object({
      provider: z.string(),
      instanceApp: z.enum(INSTANCE_APP_STATUSES),
      workspaceApps: z.boolean(),
      callbackUrl: z.string(),
      scopes: z.array(z.string()).nullable(),
      setupCaveats: z.array(z.object({ kind: z.enum(SETUP_CAVEAT_KINDS), checked: z.iso.date() })),
      command: z.string(),
    }),
  ),
});

export const systemProviderAppsRoute = defineRoute({
  id: 'system.provider_apps',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/system/provider-apps',
  auth: 'session',
  action: 'instance:read',
  params: z.object({ workspaceId: z.string() }),
  response: ProviderAppsSchema,
  summary: 'Read the provider app setup state',
  description:
    'Instance-wide: only for a session whose email is listed in KRONAUT_INSTANCE_ADMINS and who is an owner or admin of the workspace; never an API key. One entry per provider that takes a registered app, sorted by id. instanceApp is the best status over the instance apps (active, then misconfigured, then disabled), or none. callbackUrl, scopes, setupCaveats and command prefill the setup guide. Never returns a client id or secret.',
  tags: ['system'],
});

export interface ProviderAppRouteDeps {
  readonly providers: ProviderRegistry;
  readonly instanceAdmins: readonly string[];
  readonly publicBaseUrl: string;
}

function providerEntries(
  { providers, publicBaseUrl }: ProviderAppRouteDeps,
  statuses: ReadonlyMap<string, InstanceAppStatus>,
) {
  const manifests = providers
    .list()
    .map((entry) => entry.manifest)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return manifests.flatMap((manifest) => {
    const command = registerCommandLine(manifest.id);
    if (registrationShape(manifest.id) === undefined || command === null) return [];
    return [
      {
        provider: manifest.id,
        instanceApp: statuses.get(manifest.id) ?? 'none',
        workspaceApps: manifest.workspaceApps === true,
        callbackUrl: new URL(`/v1/oauth/${manifest.id}/callback`, publicBaseUrl).toString(),
        scopes: manifest.auth.scopes === undefined ? null : [...manifest.auth.scopes],
        setupCaveats: [...(manifest.setupCaveats ?? [])],
        command,
      },
    ];
  });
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
