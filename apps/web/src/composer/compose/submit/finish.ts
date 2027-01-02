import { postsRequestApproval, postsSchedule } from '@kronaut/sdk';
import { idempotency } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { approvalBody } from './approval-body.ts';
import type { ComposeInput, ScheduleWhen } from './compose-input.ts';
import { consentBody } from './consent-body.ts';
import { keyedWrite, type SaveSession } from './save-session.ts';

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

export function finish(s: SaveSession, post: Post, input: FinishInput): Promise<Post> {
  const { request, when } = input;
  const path = { workspaceId: s.workspaceId, postId: post.id };
  return keyedWrite(s, 'schedule', finishFingerprint(post, input), async (keyed) => {
    const headers = idempotency(keyed);
    if (request === null) {
      const body = scheduleBody(post, input);
      return (await postsSchedule({ client: s.client, path, body, headers })).data;
    }
    const body = approvalBody(post.version, when, request.note);
    return (await postsRequestApproval({ client: s.client, path, body, headers })).data;
  });
}
