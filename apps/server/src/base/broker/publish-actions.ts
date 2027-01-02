import * as z from 'zod';
import { ProviderFaultSchema } from './provider-fault.ts';
import { action, Id, NETWORK_DEADLINE_MS } from './spec.ts';

const RUN_DEADLINE_MS = 30 * 60_000;
// Longer than one try and the renewal of a token that expired before it.
const COVER_DEADLINE_MS = 4 * 60_000;
const MAX_PART_MEDIA = 35;

const Position = z.int().min(0).max(99);
// The record says the rest. The error is what the network said about a send whose result stays unknown.
const Settled = z.strictObject({
  kind: z.literal('settled'),
  error: ProviderFaultSchema.optional(),
});
const Pending = z.strictObject({ kind: z.literal('pending'), pollAfterMs: z.number().min(0) });
const Code = z.string().max(100);
const Text = z.string().max(2000);

const RUN_REFUSALS = [
  'app',
  'canceled',
  'channel',
  'fenced',
  'lease_lost',
  'no_credential',
  'paused',
  'running',
  'stopping',
] as const;

// Both answers add only what the send record can't say. After either one the app reads the record.
export const PUBLISH_ACTIONS = {
  'publish.run': action({
    input: z.strictObject({
      workspaceId: Id,
      destinationId: Id,
      attemptId: Id,
      position: Position,
      afterRefresh: z.boolean(),
      consent: z.unknown().optional(),
      media: z.array(z.strictObject({ id: Id, url: z.string().max(2048) })).max(MAX_PART_MEDIA),
    }),
    answer: z.discriminatedUnion('kind', [
      Settled,
      Pending,
      z.strictObject({ kind: z.literal('refused'), reason: z.enum(RUN_REFUSALS) }),
      z.strictObject({ kind: z.literal('invalid'), code: Code }),
      z.strictObject({
        kind: z.literal('failed'),
        error: ProviderFaultSchema,
        refresh: z.enum(['refreshed', 'later', 'lost', 'rejected', 'app']).optional(),
      }),
    ]),
    deadlineMs: RUN_DEADLINE_MS,
  }),
  'publish.check': action({
    input: z.strictObject({
      workspaceId: Id,
      destinationId: Id,
      position: Position,
      poll: z.boolean(),
    }),
    answer: z.discriminatedUnion('kind', [
      Settled,
      Pending,
      // Another channel than the one it was sent to, or an older version of the content that is live.
      z.strictObject({ kind: z.literal('other_channel') }),
      z.strictObject({ kind: z.literal('other_content') }),
      z.strictObject({ kind: z.literal('later') }),
      z.strictObject({
        kind: z.literal('unclear'),
        code: Code.optional(),
        message: Text.optional(),
      }),
    ]),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
  // One try to set the cover of a live video (ADR-0129), if it is due and may still be set.
  'publish.cover': action({
    input: z.strictObject({ workspaceId: Id, destinationId: Id }),
    answer: z.strictObject({ kind: z.literal('done') }),
    deadlineMs: COVER_DEADLINE_MS,
  }),
} as const;
