import { inTransaction } from '@kronaut/db';
import * as z from 'zod';
import {
  BROKER_ACTIONS,
  BROKER_REFUSALS,
  type BrokerActionName,
  type BrokerAnswer,
  type BrokerInput,
  type BrokerOutcome,
} from './actions.ts';
import type { Dispatch } from './dispatch.ts';
import { type Exchange, fitsLine, requestLine } from './wire.ts';

const ReplySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('answer'), answer: z.unknown() }),
  z.strictObject({ kind: z.literal('refused'), reason: z.enum(BROKER_REFUSALS) }),
  z.strictObject({ kind: z.literal('not_started') }),
  z.strictObject({ kind: z.literal('unknown') }),
]);

export interface BrokerClient {
  call<N extends BrokerActionName>(
    name: N,
    input: BrokerInput<N>,
    gone?: AbortSignal,
  ): Promise<BrokerOutcome<BrokerAnswer<N>>>;
}

function readReply<N extends BrokerActionName>(
  name: N,
  line: string,
): BrokerOutcome<BrokerAnswer<N>> {
  let json: unknown;
  try {
    json = JSON.parse(line);
  } catch {
    return { kind: 'unknown' };
  }
  const reply = ReplySchema.safeParse(json);
  if (!reply.success) return { kind: 'unknown' };
  if (reply.data.kind !== 'answer') return reply.data;
  const answer = BROKER_ACTIONS[name].answer.safeParse(reply.data.answer);
  return answer.success
    ? { kind: 'answer', answer: answer.data as BrokerAnswer<N> }
    : { kind: 'unknown' };
}

export function createBrokerClient(exchange: Exchange): BrokerClient {
  return {
    async call(name, input, gone) {
      // The broker may need the rows this transaction holds, and the two would wait for each other.
      if (inTransaction()) {
        throw new Error(`broker action ${name} was called inside a database transaction`);
      }
      const line = requestLine(name, input);
      if (!fitsLine(line)) return { kind: 'refused', reason: 'too_large' };
      const reply = await exchange(line, BROKER_ACTIONS[name].deadlineMs, gone);
      return reply.kind === 'line' ? readReply(name, reply.line) : reply;
    },
  };
}

export function inProcess(dispatch: Dispatch): Exchange {
  return async (line, _deadlineMs, gone = new AbortController().signal) => ({
    kind: 'line',
    line: await dispatch(line, gone),
  });
}
