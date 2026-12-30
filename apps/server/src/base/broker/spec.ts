import * as z from 'zod';

export interface BrokerAction<I extends z.ZodType, A extends z.ZodType> {
  readonly input: I;
  readonly answer: A;
  readonly deadlineMs: number;
}

export function action<I extends z.ZodType, A extends z.ZodType>(
  spec: BrokerAction<I, A>,
): BrokerAction<I, A> {
  return spec;
}

export const DEADLINE_MS = 30_000;
// One call to a network may take 30 s. The action has to outlast it, or a silent network looks like a silent broker.
export const NETWORK_DEADLINE_MS = 45_000;
export const Id = z.guid();
export const Who = z.strictObject({ userId: Id, requestId: z.string().max(200) });
export const NotFound = z.strictObject({ kind: z.literal('not_found') });
