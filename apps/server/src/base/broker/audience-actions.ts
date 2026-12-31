import * as z from 'zod';
import { action, Id } from './spec.ts';

const READ_DEADLINE_MS = 90_000;
// Just past the deadline, so a read that died frees its post and a late one can't store anything.
export const READ_LEASE_SECONDS = 100;

export const AUDIENCE_ACTIONS = {
  // The broker stores what it read. The app learns only how it went.
  'audience.read': action({
    input: z.strictObject({ workspaceId: Id, destinationId: Id }),
    answer: z.strictObject({
      outcome: z.enum([
        'complete',
        'partial',
        'failed',
        'rate_limited',
        'reconnect',
        'post_gone',
        'busy',
        'dropped',
        'skipped',
      ]),
    }),
    deadlineMs: READ_DEADLINE_MS,
  }),
} as const;
