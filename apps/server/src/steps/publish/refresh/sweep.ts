import type { Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { BrokerAnswer } from '../../../base/broker/actions.ts';
import { askBroker } from '../../../base/broker/ask.ts';
import type { BrokerClient } from '../../../base/broker/client.ts';
import type { ProviderEntry, ProviderRegistry } from '../../../base/providers/providers.ts';
import { ACCESS_LEAD_MS } from './refresh.ts';
import { canRefresh } from './refresh-lease.ts';

export interface RefreshSweepDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly logger: Logger;
}

type Answer = BrokerAnswer<'credential.refresh'>;

type SweepCounts = Record<
  Exclude<Answer['result'], 'not_due'> | 'due' | 'expiring' | 'alreadyWarned' | 'failed',
  number
>;

interface SweepPass {
  readonly task: 'refresh' | 'warn';
  readonly leadMs: number;
  readonly window: number;
}

const SWEEP_WINDOW = 1000;

function count(counts: SweepCounts, { result, warning }: Answer): void {
  if (result !== 'not_due') {
    counts.due++;
    counts[result]++;
  }
  if (warning === 'sent') counts.expiring++;
  if (warning === 'already') counts.alreadyWarned++;
}

async function runPass(
  deps: RefreshSweepDeps,
  { task, leadMs, window }: SweepPass,
  counts: SweepCounts,
): Promise<void> {
  const rows = await deps.db.sweeps.expiringCredentials(leadMs / 1000, window);
  const fields = { task: 'credential_refresh', pass: task };
  if (rows.length === window) {
    deps.logger.warn(
      { ...fields, window },
      'the credential sweep window is full; credentials past it wait for a later run',
    );
  }
  for (const { workspaceId, id: credentialId } of rows) {
    try {
      const input = { workspaceId, credentialId, task };
      count(counts, await askBroker(deps.broker, 'credential.refresh', input));
    } catch (err) {
      counts.failed++;
      deps.logger.error({ err, ...fields, credentialId }, 'refreshing a credential failed');
    }
  }
}

function warnLead(entry: ProviderEntry): number {
  return entry.manifest.auth.warnLeadMs;
}

export async function refreshExpiring(
  deps: RefreshSweepDeps,
  window: number = SWEEP_WINDOW,
): Promise<string> {
  const { kind } = await deps.broker.call('ping', {});
  if (kind !== 'answer') return JSON.stringify({ broker: 'down' });
  const entries = deps.providers.list();
  const refreshable = entries.filter(canRefresh);
  const unrefreshable = entries.filter((entry) => !canRefresh(entry));
  const counts: SweepCounts = {
    due: 0,
    refreshed: 0,
    skipped: 0,
    rejected: 0,
    app: 0,
    transient: 0,
    expiring: 0,
    alreadyWarned: 0,
    failed: 0,
  };
  const refreshLeadMs = Math.max(ACCESS_LEAD_MS, ...refreshable.map(warnLead));
  await runPass(deps, { task: 'refresh', leadMs: refreshLeadMs, window }, counts);
  if (unrefreshable.length > 0) {
    const warnLeadMs = Math.max(...unrefreshable.map(warnLead));
    await runPass(deps, { task: 'warn', leadMs: warnLeadMs, window }, counts);
  }
  return JSON.stringify(counts);
}
