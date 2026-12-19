import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { pathId } from '../../../base/http/params.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import type { ProviderEntry, ProviderRegistry } from '../../../base/providers/providers.ts';
import {
  type WorkspaceAppSecret,
  workspaceAppSecrets,
} from '../../../base/providers/registration.ts';
import type { ChannelRouteDeps } from '../deps.ts';
import type { WorkspaceAppActor } from './save.ts';
import type { WorkspaceAppRow } from './store.ts';

export const PATH = '/v1/workspaces/:workspaceId/provider-apps';
const PROVIDER = /^[a-z0-9_]{2,32}$/;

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

export type AppShape = 'client_secret' | 'bot_token' | 'any';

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

export function actorOf(
  deps: ChannelRouteDeps,
  ctx: RequestContext,
  workspace: string,
): WorkspaceAppActor {
  const workspaceId = pathId('workspace', workspace);
  ctx.authorize('provider_apps:manage', { workspaceId });
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  return { ctx, keyring: deps.keyring, workspaceId, userId: ctx.session.userId };
}

export function takesBotToken(entry: ProviderEntry): boolean {
  return entry.manifest.auth.connect === 'chat';
}

function fitsShape(entry: ProviderEntry, shape: AppShape): boolean {
  if (shape === 'any') return true;
  return takesBotToken(entry) === (shape === 'bot_token');
}

export function supportedEntry(
  providers: ProviderRegistry,
  target: { readonly provider: string; readonly path: string; readonly shape: AppShape },
): ProviderEntry {
  const entry = PROVIDER.test(target.provider) ? providers.get(target.provider) : undefined;
  if (entry?.manifest.workspaceApps !== true || !fitsShape(entry, target.shape)) {
    throw new HttpError('unprocessable', 'This provider does not take a workspace app.', {
      details: [{ path: target.path, code: 'not_supported' }],
    });
  }
  return entry;
}
