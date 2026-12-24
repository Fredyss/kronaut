import * as z from 'zod';
import type { BrokerClient } from '../../base/broker/client.ts';

export const BrokerStatusSchema = z.enum(['ok', 'unreachable', 'not_answering']);

export async function brokerStatus(
  broker: BrokerClient,
): Promise<z.infer<typeof BrokerStatusSchema>> {
  const { kind } = await broker.call('ping', {});
  if (kind === 'answer') return 'ok';
  return kind === 'not_started' ? 'unreachable' : 'not_answering';
}
