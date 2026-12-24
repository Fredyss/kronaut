import type { Actor, Database } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import type { Logger } from 'pino';
import * as z from 'zod';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { RevokeJob } from '../../infrastructure/jobs/jobs.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface RevokeDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly logger: Logger;
}

// Jobs queued by a version before the broker name a credential instead of its channel.
const PayloadSchema = z.union([
  z.object({ workspaceId: z.guid(), accountId: z.guid() }),
  z.object({ workspaceId: z.guid(), id: z.guid(), version: z.int().positive() }),
]);
type Payload = z.output<typeof PayloadSchema>;

async function channelOf(db: Database, payload: Payload): Promise<RevokeJob | null> {
  if ('accountId' in payload) return payload;
  const { workspaceId, id } = payload;
  const row = await db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .selectFrom('account_credentials')
      .select('social_account_id')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', id)
      .executeTakeFirst(),
  );
  return row === undefined ? null : { workspaceId, accountId: row.social_account_id };
}

export async function runRevoke(deps: RevokeDeps, job: RevokeJob): Promise<string> {
  const { result, flagged } = await askBroker(deps.broker, 'channel.revoke', job);
  if (result === 'try_later') throw new Error('the network could not revoke the token now');
  deps.logger.info({ accountId: job.accountId, result, flagged }, 'revoke job done');
  return result;
}

export function revokeTask(deps: RevokeDeps): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('revoke job payload is invalid');
      return;
    }
    const channel = await channelOf(deps.db, parsed.data);
    if (channel !== null) await runRevoke(deps, channel);
  };
}
