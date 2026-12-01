import type { BotIdentity } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import { sealWorkspaceBotToken } from '../../../infrastructure/credentials/credential-store.ts';
import {
  audit,
  registerStored,
  type StoredApp,
  storeConflict,
  type WorkspaceAppActor,
} from './save.ts';
import { liveWorkspaceApp, type WorkspaceAppRow, workspaceAppById } from './store.ts';

export interface BotToken {
  readonly provider: string;
  readonly bot: BotIdentity;
  readonly token: string;
}

function botChanged(): HttpError {
  return new HttpError('conflict', 'The token belongs to another bot than the registered one.', {
    details: [{ path: 'body.botToken', code: 'bot_changed' }],
  });
}

async function replaceToken(
  trx: TenantDb,
  actor: WorkspaceAppActor,
  { live, stored }: { readonly live: WorkspaceAppRow; readonly stored: StoredApp },
): Promise<WorkspaceAppRow> {
  if (live.client_id !== stored.clientId) throw botChanged();
  await trx
    .updateTable('provider_apps')
    .set({ ...stored.seal(live.id), status: 'active' })
    .where('workspace_id', '=', actor.workspaceId)
    .where('id', '=', live.id)
    .execute();
  const app = await workspaceAppById(trx, actor.workspaceId, live.id);
  await audit(trx, actor, { action: 'provider_app.bot_token_replaced', app });
  return app;
}

// A new token for the same bot keeps the row. Another bot is refused: the channels made the old one their admin.
export async function saveBotToken(
  actor: WorkspaceAppActor,
  { provider, bot, token }: BotToken,
): Promise<WorkspaceAppRow> {
  const { workspaceId, keyring } = actor;
  const stored: StoredApp = {
    provider,
    clientId: bot.id,
    seal: (id) => ({
      ...sealWorkspaceBotToken(keyring, { id, provider, workspaceId }, token),
      bot_username: bot.username,
    }),
  };
  try {
    return await actor.ctx.tenant(async (trx) => {
      const live = await liveWorkspaceApp(trx, workspaceId, provider);
      if (live !== null) return await replaceToken(trx, actor, { live, stored });
      return await registerStored(trx, actor, stored);
    });
  } catch (err) {
    throw storeConflict(err, { path: 'body.botToken', code: 'client_id_taken' });
  }
}
