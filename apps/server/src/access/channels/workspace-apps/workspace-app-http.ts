import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { pathId } from '../../../base/http/params.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import type { ProviderEntry, ProviderRegistry } from '../../../base/providers/providers.ts';
import {
  type WorkspaceAppSecret,
  workspaceAppSecrets,
} from '../../../base/providers/registration.ts';
import { PROVIDER_ID } from '../deps.ts';
import { type WorkspaceAppRow, workspaceAppById } from './store.ts';
import { type AppShape, takesWorkspaceApp } from './workspace-app-shape.ts';

export const PATH = '/v1/workspaces/:workspaceId/provider-apps';

export const ProviderParams = z.object({ workspaceId: z.string(), provider: z.string() });

export const WorkspaceAppSchema = z.object({
  provider: z.string(),
  clientId: z.string(),
  botUsername: z.string().nullable(),
  status: z.enum(['active', 'misconfigured', 'disabled']),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

const SECRET_NAMES: Readonly<Record<WorkspaceAppSecret, string>> = {
  client_secret: 'a client secret',
  bot_token: 'a bot token',
};

function sentence(parts: readonly string[]): string {
  const last = parts.at(-1) ?? '';
  return parts.length < 2 ? last : `${parts.slice(0, -1).join(', ')} and ${last}`;
}

const TAKERS = sentence(
  workspaceAppSecrets().map(([provider, secret]) => `${provider} with ${SECRET_NAMES[secret]}`),
);

export const RULES = `Secrets are write-only and never returned. Only providers that allow a workspace's own app accept one (422 not_supported on the provider); today that is ${TAKERS}. Owners and admins only, never an API key.`;

export function itemOf(row: WorkspaceAppRow) {
  return WorkspaceAppSchema.parse({
    provider: row.provider,
    clientId: row.client_id,
    botUsername: row.bot_username,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  });
}

export function askedBy(ctx: RequestContext, workspace: string) {
  const workspaceId = pathId('workspace', workspace);
  ctx.authorize('provider_apps:manage', { workspaceId });
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  return { workspaceId, who: { userId: ctx.session.userId, requestId: ctx.requestId } };
}

export async function savedItem(
  ctx: RequestContext,
  { workspaceId, appId }: { readonly workspaceId: string; readonly appId: string },
) {
  return itemOf(await ctx.tenant((trx) => workspaceAppById(trx, workspaceId, appId)));
}

export function noLiveApp(): HttpError {
  return new HttpError('not_found', 'The workspace has no app for this provider.');
}

export function storeConflict(
  kind: 'exists' | 'client_id_taken',
  taken: { readonly path: string; readonly code: string },
): HttpError {
  if (kind === 'exists') {
    return new HttpError('conflict', 'The workspace already has an app for this provider.', {
      details: [{ path: 'body.provider', code: 'workspace_app_exists' }],
    });
  }
  return new HttpError('conflict', 'This client id is already registered on this server.', {
    details: [taken],
  });
}

export function supportedEntry(
  providers: ProviderRegistry,
  target: { readonly provider: string; readonly path: string; readonly shape: AppShape },
): ProviderEntry {
  const entry = PROVIDER_ID.test(target.provider) ? providers.get(target.provider) : undefined;
  if (entry === undefined || !takesWorkspaceApp(entry, target.shape)) {
    throw new HttpError('unprocessable', 'This provider does not take a workspace app.', {
      details: [{ path: target.path, code: 'not_supported' }],
    });
  }
  return entry;
}
