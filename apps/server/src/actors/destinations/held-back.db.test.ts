import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  call,
  errorOf,
  fetched,
  insertGrant,
  owner,
  ownerAuth,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { act, destinationRow, type InState, ok, postIn } from './testing.ts';

let test: TestDatabase;
let key: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  key = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:schedule', 'posts:cancel'],
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

type ItemState = 'confirmed' | 'sending' | 'failed';

async function heldAfterRestore(): Promise<InState> {
  const target = await postIn('blocked');
  await setReason(target);
  return { ...target, version: (await destinationRow(target.destinationId)).version };
}

async function stoppedAs(state: 'blocked' | 'failed', ...items: readonly ItemState[]) {
  const target = await postIn(state);
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('destination_items')
      .values(
        items.map((state, position) => ({
          workspace_id: workspaceId,
          destination_id: target.destinationId,
          position,
          role: position === 0 ? 'main' : 'thread',
          state,
          send_started_at: sql<Date>`now()`,
          remote_id: state === 'confirmed' ? `r-${position}` : null,
        })),
      )
      .execute(),
  );
  return target;
}

function stoppedWith(...items: readonly ItemState[]) {
  return stoppedAs('blocked', ...items);
}

async function cancelPost(target: InState, auth: Auth): Promise<Response> {
  const { version } = await fetched(target.post);
  return await call('POST', `posts/${target.post.id}/cancel`, auth, { expectedVersion: version });
}

async function setReason(target: InState): Promise<void> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ state_reason: 'restore_quarantine' })
      .where('id', '=', target.destinationId)
      .executeTakeFirstOrThrow(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

async function stateOf(target: InState): Promise<string> {
  return (await destinationRow(target.destinationId)).state;
}

describe('a destination held back after a restore (ADR-0020)', () => {
  it.each([
    ['key', () => key],
    ['person', () => ownerAuth],
  ])('asks a %s for the duplicate acknowledgement', async (_, auth) => {
    const target = await heldAfterRestore();
    const response = await act(target, 'send-again', { mode: 'asap' }, auth());
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
    ]);
    expect(await stateOf(target)).toBe('blocked');
  });

  it('is released by a person who acknowledges', async () => {
    const target = await heldAfterRestore();
    await ok(await act(target, 'send-again', { mode: 'asap', acknowledgeDuplicate: true }));
    expect(await stateOf(target)).toBe('scheduled');
  });
});

describe.each([
  ['held back after a restore', heldAfterRestore],
  ['blocked with a part in flight', () => stoppedWith('sending')],
  ['failed with a part in flight', () => stoppedAs('failed', 'sending')],
])('canceling a destination %s', (_, stopped) => {
  it('is refused to a key', async () => {
    const target = await stopped();
    const before = await stateOf(target);
    const response = await act(target, 'cancel', {}, key);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({ code: 'forbidden' });
    expect(await stateOf(target)).toBe(before);
  });

  it('is skipped when a key cancels the post', async () => {
    const target = await stopped();
    const before = await stateOf(target);
    expect((await cancelPost(target, key)).status).toBe(409);
    expect(await stateOf(target)).toBe(before);
  });

  it('is open to a person, one by one or with the post', async () => {
    const alone = await stopped();
    await ok(await act(alone, 'cancel'));
    expect(await stateOf(alone)).toBe('canceled');
    const whole = await stopped();
    await ok(await cancelPost(whole, ownerAuth));
    expect(await stateOf(whole)).toBe('canceled');
  });
});

it.each([
  ['nothing may be live', () => stoppedWith('failed')],
  ['a live part keeps it canceled (ADR-0085)', () => stoppedWith('confirmed', 'sending')],
])('lets a key cancel when %s', async (_, stopped) => {
  const target = await stopped();
  await ok(await act(target, 'cancel', {}, key));
  expect(await stateOf(target)).toBe('canceled');
});

function deletePost(target: InState, auth: Auth): Promise<Response> {
  return call('DELETE', `posts/${target.post.id}`, auth);
}

it('keeps a partly live destination held by a restore for a person', async () => {
  const target = await stoppedWith('confirmed', 'sending');
  await setReason(target);
  const { version } = await destinationRow(target.destinationId);
  expect((await act({ ...target, version }, 'cancel', {}, key)).status).toBe(403);
  expect(await stateOf(target)).toBe('blocked');
});

describe('deleting a post', () => {
  it.each([
    ['held back after a restore', heldAfterRestore],
    ['blocked with a part in flight', () => stoppedWith('sending')],
    ['unconfirmed', () => postIn('unconfirmed')],
  ])('is refused to a key and open to a person while it is %s', async (_, stopped) => {
    const target = await stopped();
    const before = await stateOf(target);
    const response = await deletePost(target, key);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({ code: 'forbidden' });
    expect(await stateOf(target)).toBe(before);
    expect((await deletePost(target, ownerAuth)).status).toBe(204);
  });

  it('is open to a key when nothing may be live', async () => {
    expect((await deletePost(await stoppedWith('failed'), key)).status).toBe(204);
  });
});
