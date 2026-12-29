import { HttpError } from '../http/errors.ts';
import type { RequestContext } from '../http/request.ts';
import type { BrokerActionName, BrokerAnswer, BrokerInput } from './actions.ts';
import type { BrokerClient } from './client.ts';

type PersonActionName = {
  [N in BrokerActionName]: 'who' extends keyof BrokerInput<N> ? N : never;
}[BrokerActionName];

async function ask<N extends BrokerActionName>(
  broker: BrokerClient,
  name: N,
  input: BrokerInput<N>,
): Promise<BrokerAnswer<N>> {
  const outcome = await broker.call(name, input);
  if (outcome.kind === 'answer') return outcome.answer;
  if (outcome.kind === 'refused') throw new Error(`the broker refused ${name}: ${outcome.reason}`);
  throw new HttpError('unavailable', 'The part of Kronaut that keeps secrets does not answer.');
}

export async function askBroker<N extends Exclude<BrokerActionName, PersonActionName>>(
  broker: BrokerClient,
  name: N,
  input: BrokerInput<N>,
): Promise<BrokerAnswer<N>> {
  return await ask(broker, name, input);
}

// The broker writes in a transaction of its own, so the person's rights are read again right before it is asked.
export async function askForPerson<N extends PersonActionName>(
  ctx: Pick<RequestContext, 'tenant'>,
  broker: BrokerClient,
  name: N,
  input: BrokerInput<N>,
): Promise<BrokerAnswer<N>> {
  await ctx.tenant(async () => undefined);
  return await ask(broker, name, input);
}
