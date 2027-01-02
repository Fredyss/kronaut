import { postsRequestApproval, postsSchedule } from '@kronaut/sdk';
import { idempotency } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { approvalBody } from './approval-body.ts';
import type { ComposeInput, ScheduleWhen } from './compose-input.ts';
import { consentBody } from './consent-body.ts';
import { keyedWrite, type SaveSession, type Write } from './save-session.ts';
import { isScheduled, sameWhen } from './submit-opened.ts';

export type FinishInput = Pick<ComposeInput, 'request' | 'consent' | 'acknowledgeDuplicate'> & {
  readonly when: ScheduleWhen;
};

function scheduleBody(post: Post, { when, consent, acknowledgeDuplicate }: FinishInput) {
  return {
    expectedVersion: post.version,
    ...when,
    ...consentBody(post, consent, 'draft'),
    ...(acknowledgeDuplicate === true ? { acknowledgeDuplicate } : {}),
  };
}

export function finishFingerprint(post: Post, input: FinishInput): string {
  const { request, when } = input;
  return JSON.stringify(
    request === null
      ? { postId: post.id, body: scheduleBody(post, input) }
      : { postId: post.id, request: approvalBody(post.version, when, request.note) },
  );
}

// A request keeps the time it asks for on the post, and one for the queue or for now has none.
function isFinished(post: Post, { request, when }: FinishInput): boolean {
  if (request === null) return isScheduled(post) && sameWhen(post, when);
  return post.publishSummary === 'in_review' && (when.mode !== 'instant' || sameWhen(post, when));
}

export function finish(s: SaveSession, post: Post, input: FinishInput): Promise<Post> {
  const { request, when } = input;
  const path = { workspaceId: s.workspaceId, postId: post.id };
  const write: Write = {
    slot: 'schedule',
    fingerprint: finishFingerprint(post, input),
    makes: { versions: 1, is: (read) => isFinished(read, input) },
  };
  return keyedWrite(s, write, async (keyed) => {
    const headers = idempotency(keyed);
    if (request === null) {
      const body = scheduleBody(post, input);
      return (await postsSchedule({ client: s.client, path, body, headers })).data;
    }
    const body = approvalBody(post.version, when, request.note);
    return (await postsRequestApproval({ client: s.client, path, body, headers })).data;
  });
}
