import type { Database } from '@kronaut/db';
import type { Logger } from 'pino';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';

export interface ClickSweepDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly logger: Logger;
}

export async function pullClicks(deps: ClickSweepDeps): Promise<string> {
  const { kind } = await deps.broker.call('ping', {});
  if (kind !== 'answer') return JSON.stringify({ broker: 'down' });
  const walk = { task: CRON_TASKS.shortLinkClicks, closed: 'skip' } as const;
  const counts = { read: 0, postponed: 0, stopped: 0, failed: 0 };
  return await sweepCron(deps, walk, counts, async (workspaceId) => {
    const seen = await askBroker(deps.broker, 'links.clicks', { workspaceId });
    counts.read += seen.read;
    counts.postponed += seen.postponed;
    counts.stopped += seen.stopped;
  });
}
