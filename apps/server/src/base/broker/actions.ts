import { WEBHOOK_EVENT_TYPES } from '@kronaut/contract';
import * as z from 'zod';
import { ANALYTICS_ACTIONS } from './analytics-actions.ts';
import { AUTHENTICATOR_ACTIONS } from './authenticator-actions.ts';
import { APP_ACTIONS, CHANNEL_ACTIONS, META_ACTIONS } from './channel-actions.ts';
import { PUBLISH_ACTIONS } from './publish-actions.ts';
import { action, DEADLINE_MS, Id, NETWORK_DEADLINE_MS, NotFound, Who } from './spec.ts';

const Url = z.string().max(2048);
const Endpoint = z.strictObject({ workspaceId: Id, endpointId: Id, who: Who });
const Secret = z.strictObject({ kind: z.literal('secret'), endpointId: Id, secret: z.string() });
const Count = z.int().nonnegative();
const Status = z.int().min(100).max(999);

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
      z.strictObject({ kind: z.literal('not_sent') }),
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
  'links.ensure': action({
    input: z.strictObject({ workspaceId: Id, destinationId: Id }),
    answer: z.strictObject({ left: Count }),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
  'links.clicks': action({
    input: z.strictObject({ workspaceId: Id }),
    answer: z.strictObject({ read: Count, postponed: Count, stopped: Count }),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
  'workspace.tidy': action({
    input: z.strictObject({ workspaceId: Id }),
    answer: z.strictObject({
      webhookSecrets: Count,
      connects: Count,
      shortLinks: Count,
      resends: Count,
      sendRecords: Count,
      sendContents: Count,
    }),
    deadlineMs: DEADLINE_MS,
  }),
  ...CHANNEL_ACTIONS,
  ...APP_ACTIONS,
  ...META_ACTIONS,
  ...ANALYTICS_ACTIONS,
  ...PUBLISH_ACTIONS,
  ...AUTHENTICATOR_ACTIONS,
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
