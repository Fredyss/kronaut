import type { TenantDb } from '@kronaut/db';
import { auditChannel } from '../../access/channels/audit/system-audit.ts';
import {
  type Accounts,
  credentialsDue,
  DATA_DELETION_REQUESTED,
  dataDue,
  deletionDue,
  retentionRules,
} from '../../access/channels/retention-rules.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import {
  deleteCredentials,
  retryDeadlock,
  wipeEverything,
  wipeProfile,
} from '../../broker-steps/wipe/wipe.ts';

type Input = BrokerInput<'channel.drop_data'>;
type Due = (eb: Accounts) => ReturnType<typeof credentialsDue>;

function dueFor(deps: NetworkDeps, what: Input['what']): Due {
  if (what === 'credentials') return credentialsDue;
  if (what === 'requested') return deletionDue;
  const rules = retentionRules(deps.providers);
  return (eb) => eb.or(rules.map((rule) => dataDue(eb, rule)));
}

function auditOf(what: Input['what']) {
  if (what === 'credentials') return { action: 'channel.credentials_deleted', reason: 'retention' };
  if (what === 'all') return { action: 'channel.data_purged' };
  return { action: 'channel.data_purged', reason: DATA_DELETION_REQUESTED };
}

// Not FOR UPDATE, for the reason in broker/meta/apply.ts.
async function lockIfDue(
  trx: TenantDb,
  { workspaceId, accountId }: Input,
  due: Due,
): Promise<boolean> {
  const row = await trx
    .selectFrom('social_accounts as a')
    .select('a.id')
    .where('a.workspace_id', '=', workspaceId)
    .where('a.id', '=', accountId)
    .where(due)
    .forNoKeyUpdate()
    .executeTakeFirst();
  return row !== undefined;
}

// The app only names the channel. A channel that was connected again meanwhile is not due and keeps everything.
export async function dropData(
  deps: NetworkDeps,
  input: Input,
): Promise<BrokerAnswer<'channel.drop_data'>> {
  const { workspaceId, accountId, correlationId, what } = input;
  const everything = what !== 'credentials';
  const due = dueFor(deps, what);
  return await retryDeadlock(() =>
    inWorkspace(deps, workspaceId, async (trx) => {
      if (!(await lockIfDue(trx, input, due))) return { due: false, credentials: 0 };
      const credentials = await deleteCredentials(trx, { workspaceId, accountId });
      if (what === 'all') await wipeProfile(trx, { workspaceId, accountId });
      if (what === 'requested') await wipeEverything(trx, { workspaceId, accountId });
      if (everything || credentials > 0) {
        await auditChannel(trx, { workspaceId, accountId, correlationId, ...auditOf(what) });
      }
      return { due: true, credentials };
    }),
  );
}
