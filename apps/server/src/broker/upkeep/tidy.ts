import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { purgeShortLinks } from '../../broker-steps/shorten/gc.ts';
import { tidySends } from './send-records.ts';

async function dropExpiredSecrets(db: Database, workspaceId: string): Promise<number> {
  return await db.withTenant(workspaceId, { kind: 'system' }, async (trx) => {
    const { numUpdatedRows } = await trx
      .updateTable('webhook_endpoints')
      .set({
        previous_secret_ciphertext: null,
        previous_secret_nonce: null,
        previous_secret_wrapped_dek: null,
        previous_secret_expires_at: null,
      })
      .where('workspace_id', '=', workspaceId)
      .where('previous_secret_expires_at', '<=', sql<Date>`now()`)
      .executeTakeFirstOrThrow();
    return Number(numUpdatedRows);
  });
}

async function dropExpiredConnects(db: Database, workspaceId: string): Promise<number> {
  return await db.withTenant(workspaceId, { kind: 'system' }, async (trx) => {
    const { numDeletedRows } = await trx
      .deleteFrom('channel_connects')
      .where('workspace_id', '=', workspaceId)
      .where('expires_at', '<=', sql<Date>`now()`)
      .executeTakeFirstOrThrow();
    return Number(numDeletedRows);
  });
}

export async function tidyWorkspace(
  { db }: { readonly db: Database },
  { workspaceId }: BrokerInput<'workspace.tidy'>,
): Promise<BrokerAnswer<'workspace.tidy'>> {
  return {
    webhookSecrets: await dropExpiredSecrets(db, workspaceId),
    connects: await dropExpiredConnects(db, workspaceId),
    shortLinks: await purgeShortLinks(db, workspaceId),
    ...(await tidySends(db, workspaceId)),
  };
}
