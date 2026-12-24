import { WEBHOOK_EVENT_TYPES } from '@kronaut/contract';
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

const DEADLINE_MS = 30_000;
const Id = z.uuid();
const Who = z.strictObject({ userId: Id, requestId: z.string().max(200) });
const Url = z.string().max(2048);
const Endpoint = z.strictObject({ workspaceId: Id, endpointId: Id, who: Who });
const NotFound = z.strictObject({ kind: z.literal('not_found') });
const Secret = z.strictObject({ kind: z.literal('secret'), endpointId: Id, secret: z.string() });
const Status = z.int().min(100).max(599);

// The whole setting as it should be. Without a key the stored one stays, which only an unchanged address allows.
const Shortener = z.strictObject({
  workspaceId: Id,
  provider: z.enum(['dub', 'kutt']),
  baseUrl: Url,
  domain: z.string().max(190).nullable(),
  apiKey: z.string().max(1024).nullable(),
  replaces: z.strictObject({ id: Id, updatedAt: z.iso.datetime() }).nullable(),
});
const SHORTENER_REFUSALS = ['exists', 'not_found', 'changed', 'key_required'] as const;

export const BROKER_ACTIONS = {
  ping: action({
    input: z.strictObject({}),
    answer: z.strictObject({ version: z.string() }),
    deadlineMs: 5_000,
  }),
  'webhook.create': action({
    input: z.strictObject({
      workspaceId: Id,
      url: Url,
      events: z.array(z.enum(WEBHOOK_EVENT_TYPES)).min(1).max(WEBHOOK_EVENT_TYPES.length),
      description: z.string().max(1000).nullable(),
      who: Who,
    }),
    answer: z.discriminatedUnion('kind', [Secret, z.strictObject({ kind: z.literal('full') })]),
    deadlineMs: DEADLINE_MS,
  }),
  'webhook.change_url': action({
    input: Endpoint.extend({ url: Url }),
    answer: z.discriminatedUnion('kind', [
      Secret,
      NotFound,
      z.strictObject({ kind: z.literal('unchanged') }),
    ]),
    deadlineMs: DEADLINE_MS,
  }),
  'webhook.rotate': action({
    input: Endpoint,
    answer: z.discriminatedUnion('kind', [Secret, NotFound]),
    deadlineMs: DEADLINE_MS,
  }),
  'webhook.remove': action({
    input: Endpoint,
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('removed') }),
      NotFound,
    ]),
    deadlineMs: DEADLINE_MS,
  }),
  'webhook.deliver': action({
    input: z.strictObject({ workspaceId: Id, deliveryId: Id, attempt: z.int().positive() }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('delivered'), status: Status }),
      z.strictObject({
        kind: z.literal('failed'),
        status: Status.nullable(),
        error: z.string().regex(/^[a-z_]{1,64}$/),
      }),
      z.strictObject({ kind: z.literal('stale') }),
    ]),
    deadlineMs: DEADLINE_MS,
  }),
  'shortener.check': action({
    input: Shortener,
    answer: z.strictObject({
      result: z.enum(['ok', 'unauthorized', 'unreachable', ...SHORTENER_REFUSALS]),
    }),
    deadlineMs: DEADLINE_MS,
  }),
  'shortener.save': action({
    input: Shortener.extend({ who: Who }),
    answer: z.strictObject({ result: z.enum(['saved', ...SHORTENER_REFUSALS]) }),
    deadlineMs: DEADLINE_MS,
  }),
  'shortener.remove': action({
    input: z.strictObject({ workspaceId: Id, who: Who }),
    answer: z.strictObject({ result: z.enum(['removed', 'not_found']) }),
    deadlineMs: DEADLINE_MS,
  }),
  'workspace.tidy': action({
    input: z.strictObject({ workspaceId: Id }),
    answer: z.strictObject({ webhookSecrets: z.int().nonnegative() }),
    deadlineMs: DEADLINE_MS,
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
