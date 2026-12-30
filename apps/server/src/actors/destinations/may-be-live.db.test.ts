import type { DestinationState } from '@kronaut/core';
import { DESTINATION_TRANSITIONS } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  call,
  errorOf,
  grantAuth,
  inMinutes,
  owner,
  ownerAuth,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { insertSend } from '../../records/sends/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
import { act, type InState, ok, postIn } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const slot = () => ({ mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ });

const onPost = (post: PostDto, action: string, body: object = {}, auth: Auth = ownerAuth) =>
  call('POST', `posts/${post.id}/${action}`, auth, { expectedVersion: post.version, ...body });

const sendAgain = (target: InState, auth: Auth) => act(target, 'send-again', slot(), auth);

type Ask = (target: InState, auth: Auth) => Promise<Response>;

async function fromDraft(back: Response, auth: Auth): Promise<Response> {
  return await scheduleCall(await ok(back), slot(), auth);
}

// Every state that a destination can be scheduled from, and how.
const WAYS: Partial<Record<DestinationState, Ask>> = {
  failed: sendAgain,
  blocked: sendAgain,
  unconfirmed: sendAgain,
  scheduled: ({ post }, auth) => {
    const { mode: _, ...time } = slot();
    return onPost(post, 'reschedule', time, auth);
  },
  draft: async ({ post }, auth) => fromDraft(await onPost(post, 'unschedule'), auth),
};

const REFUSALS = [
  ['an unknown result', undefined],
  ['a refusal that proves nothing', { kind: 'transient', unproven: true }],
] as const;

describe.each(REFUSALS)('a part that may be live after %s', (_, refusal) => {
  it.each(Object.entries(WAYS))(
    'asks a person before it is scheduled from %s',
    async (from, ask) => {
      for (const auth of [ownerAuth, grantAuth]) {
        const target = await postIn(from === 'draft' ? 'scheduled' : (from as 'failed'));
        await owner.withActor(SYSTEM, (trx) =>
          insertSend(trx, target.destinationId, {
            state: 'open',
            ...(refusal === undefined ? {} : { refusal }),
          }),
        );
        const response = await ask(target, auth);
        expect(response.status).toBe(422);
        expect((await errorOf(response)).details).toEqual([
          { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
        ]);
      }
    },
  );
});

// `scheduled` moves through `draft`, in one step.
it('knows every state that leads to a new schedule', () => {
  const leads = Object.entries(DESTINATION_TRANSITIONS)
    .filter(([, to]) => to.includes('scheduled'))
    .map(([from]) => from);
  expect(Object.keys(WAYS).toSorted()).toEqual([...leads, 'scheduled'].toSorted());
});
