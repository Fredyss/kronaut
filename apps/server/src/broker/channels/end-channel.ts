import { auditChannel } from '../../access/channels/audit/system-audit.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { graceOver } from '../../base/workspaces/open.ts';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import { markDisconnected } from '../../broker-steps/wipe/wipe.ts';

// The app queues the revoke before it calls, as for a disconnect.
export async function endChannel(
  deps: Pick<NetworkDeps, 'db'>,
  { workspaceId, accountId, correlationId }: BrokerInput<'channel.end'>,
): Promise<BrokerAnswer<'channel.end'>> {
  return await inWorkspace(deps, workspaceId, async (trx) => {
    const account = await trx
      .selectFrom('social_accounts')
      .select('status')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', accountId)
      .forUpdate()
      .executeTakeFirst();
    const workspace = await trx
      .selectFrom('workspaces')
      .select(graceOver().as('due'))
      .where('id', '=', workspaceId)
      .executeTakeFirst();
    if (workspace?.due !== true) return { result: 'not_due' };
    if (account === undefined || account.status === 'disconnected') return { result: 'already' };
    await markDisconnected(trx, { workspaceId, accountId }, 'workspace_deleted');
    const action = 'channel.disconnected';
    await auditChannel(trx, { workspaceId, accountId, action, correlationId });
    return { result: 'ended' };
  });
}
