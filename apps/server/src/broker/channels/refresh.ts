import { randomUUID } from 'node:crypto';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import type { NetworkDeps } from '../../broker-steps/network/deps.ts';
import { refreshRow, warnRow } from '../../steps/publish/refresh/refresh.ts';

type Input = BrokerInput<'credential.refresh'>;

export function credentialRefresher(channels: NetworkDeps) {
  const deps = { ...channels, workerId: `broker:${randomUUID()}` };
  return async ({ task, ...row }: Input): Promise<BrokerAnswer<'credential.refresh'>> =>
    task === 'refresh' ? await refreshRow(deps, row) : await warnRow(deps, row);
}
