import { POST_METRICS } from '@kronaut/core';
import * as z from 'zod';
import { action, Id } from './spec.ts';

const READ_DEADLINE_MS = 90_000;
export const MAX_POSTS_READ = 25;

const Value = z.int().nonnegative().nullable();
const ApiVersion = z.string().max(64);
const Skipped = z.strictObject({ kind: z.literal('skipped') });
const Unreadable = z.strictObject({ kind: z.literal('unreadable') });
const Later = z.iso.datetime();
const Outcome = z.enum(['transient', 'done']);

const PostRead = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('metrics'),
    metrics: z.partialRecord(z.enum(POST_METRICS), Value),
    again: z.literal(true).optional(),
  }),
  z.strictObject({ kind: z.literal('missing') }),
  z.strictObject({ kind: z.literal('failed'), outcome: Outcome }),
  z.strictObject({ kind: z.literal('paused'), until: Later }),
]);

export const ANALYTICS_ACTIONS = {
  // The broker finds the posts' ids on the network itself. A post it could not read yet is left out of the answer.
  'analytics.post': action({
    input: z.strictObject({
      workspaceId: Id,
      accountId: Id,
      destinationIds: z.array(Id).min(1).max(MAX_POSTS_READ),
    }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('read'),
        apiVersion: ApiVersion,
        posts: z.array(z.strictObject({ destinationId: Id, read: PostRead })).max(MAX_POSTS_READ),
      }),
      z.strictObject({ kind: z.literal('failed'), outcome: Outcome }),
      z.strictObject({
        kind: z.literal('paused'),
        until: Later,
        reason: z.string().regex(/^[a-z_]{1,32}$/),
        wholeChannel: z.boolean(),
      }),
      Skipped,
      Unreadable,
    ]),
    deadlineMs: READ_DEADLINE_MS,
  }),
  // The broker saves the public profile and flags a grant that is gone; the app keeps the number.
  'analytics.account': action({
    input: z.strictObject({ workspaceId: Id, accountId: Id }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('read'), apiVersion: ApiVersion, followers: Value }),
      z.strictObject({ kind: z.literal('failed'), outcome: Outcome }),
      z.strictObject({ kind: z.literal('paused'), until: Later }),
      Skipped,
      Unreadable,
    ]),
    deadlineMs: READ_DEADLINE_MS,
  }),
} as const;
