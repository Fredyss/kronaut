import * as z from 'zod';

interface BrokerAction<I extends z.ZodType, A extends z.ZodType> {
  readonly input: I;
  readonly answer: A;
  readonly deadlineMs: number;
}

function action<I extends z.ZodType, A extends z.ZodType>(
  spec: BrokerAction<I, A>,
): BrokerAction<I, A> {
  return spec;
}

export const BROKER_ACTIONS = {
  ping: action({
    input: z.strictObject({}),
    answer: z.strictObject({ version: z.string() }),
    deadlineMs: 5_000,
  }),
} as const;

export type BrokerActionName = keyof typeof BROKER_ACTIONS;
export type BrokerInput<N extends BrokerActionName> = z.infer<(typeof BROKER_ACTIONS)[N]['input']>;
export type BrokerAnswer<N extends BrokerActionName> = z.infer<
  (typeof BROKER_ACTIONS)[N]['answer']
>;

export const BROKER_REFUSALS = ['unknown_action', 'invalid_request', 'too_large'] as const;
export type BrokerRefusal = (typeof BROKER_REFUSALS)[number];

export type BrokerOutcome<A> =
  | { readonly kind: 'answer'; readonly answer: A }
  | { readonly kind: 'refused'; readonly reason: BrokerRefusal }
  | { readonly kind: 'not_started' }
  | { readonly kind: 'unknown' };

export function isBrokerAction(name: string): name is BrokerActionName {
  return Object.hasOwn(BROKER_ACTIONS, name);
}
