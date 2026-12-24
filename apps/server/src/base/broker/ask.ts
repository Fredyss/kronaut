import { HttpError } from '../http/errors.ts';
import type { BrokerActionName, BrokerAnswer, BrokerInput } from './actions.ts';
import type { BrokerClient } from './client.ts';

export async function askBroker<N extends BrokerActionName>(
  broker: BrokerClient,
  name: N,
  input: BrokerInput<N>,
): Promise<BrokerAnswer<N>> {
  const outcome = await broker.call(name, input);
  if (outcome.kind === 'answer') return outcome.answer;
  if (outcome.kind === 'refused') throw new Error(`the broker refused ${name}: ${outcome.reason}`);
  throw new HttpError('unavailable', 'The part of Kronaut that keeps secrets does not answer.');
}
