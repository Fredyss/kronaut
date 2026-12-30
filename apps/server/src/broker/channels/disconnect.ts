import { randomUUID } from 'node:crypto';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import type { NetworkDeps } from '../../broker-steps/network/deps.ts';
import { markDisconnected } from '../../broker-steps/wipe/wipe.ts';

// The app queues the revoke before it calls, so a lost answer can't leave the network's grant in place.
export async function disconnect(
  { db }: NetworkDeps,
  { workspaceId, accountId, who }: BrokerInput<'channel.disconnect'>,
): Promise<BrokerAnswer<'channel.disconnect'>> {
  return await db.withTenant(workspaceId, { kind: 'user', id: who.userId }, async (trx) => {
    const account = await trx
      .selectFrom('social_accounts')
      .select('status')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', accountId)
      .forUpdate()
      .executeTakeFirst();
    if (account === undefined) return { result: 'not_found' };
    if (account.status === 'disconnected') return { result: 'already' };
    await markDisconnected(trx, { workspaceId, accountId }, 'user');
    await trx
      .insertInto('audit_events')
      .values({
        workspace_id: workspaceId,
        actor_kind: 'user',
        actor_id: who.userId,
        surface: 'ui',
        action: 'channel.disconnected',
        resource_kind: 'social_account',
        resource_id: accountId,
        social_account_ids: [accountId],
        outcome: 'ok',
        correlation_id: randomUUID(),
        request_id: who.requestId,
      })
      .execute();
    return { result: 'disconnected' };
  });
}
