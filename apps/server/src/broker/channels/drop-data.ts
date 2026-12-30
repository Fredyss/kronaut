import type { TenantDb } from '@kronaut/db';
import { auditChannel } from '../../access/channels/audit/system-audit.ts';
import {
  type Accounts,
  credentialsDue,
  dataDue,
  retentionRules,
} from '../../access/channels/retention-rules.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import { deleteCredentials, wipeProfile } from '../../broker-steps/wipe/wipe.ts';

type Input = BrokerInput<'channel.drop_data'>;

async function lockIfDue(
  trx: TenantDb,
  { workspaceId, accountId }: Input,
  due: (eb: Accounts) => ReturnType<typeof credentialsDue>,
): Promise<boolean> {
  const row = await trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where('a.id', '=', accountId)
    .where(due)
    .forUpdate()
    .executeTakeFirst();
  return row !== undefined;
}

// The app only names the channel. A channel that was connected again meanwhile is not due and keeps everything.
export async function dropData(
  deps: NetworkDeps,
  input: Input,
): Promise<BrokerAnswer<'channel.drop_data'>> {
  const { workspaceId, accountId, correlationId, what } = input;
  const everything = what === 'all';
  const rules = retentionRules(deps.providers);
  const due = (eb: Accounts) =>
    everything ? eb.or(rules.map((rule) => dataDue(eb, rule))) : credentialsDue(eb);
  return await inWorkspace(deps, workspaceId, async (trx) => {
    if (!(await lockIfDue(trx, input, due))) return { due: false, credentials: 0 };
    const credentials = await deleteCredentials(trx, { workspaceId, accountId });
    if (everything) await wipeProfile(trx, { workspaceId, accountId });
    if (everything || credentials > 0) {
      await auditChannel(trx, {
        workspaceId,
        accountId,
        correlationId,
        ...(everything
          ? { action: 'channel.data_purged' }
          : { action: 'channel.credentials_deleted', reason: 'retention' }),
      });
    }
    return { due: true, credentials };
  });
}
