import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  CLI,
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
import { insertSends } from '../../records/sends/testing.ts';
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
  await owner.withActor(SYSTEM, async (trx) => {
    await trx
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
      .execute();
    await insertSends(trx, target.destinationId, items);
  });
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

describe('RES-02 a destination the release marked, before the worker came by (ADR-0020)', () => {
  async function marked(
    state: 'failed' | 'chain_next' | 'scheduled' | 'verifying',
  ): Promise<InState> {
    const target = await postIn(state);
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ restore_held: true })
        .where('id', '=', target.destinationId)
        .execute(),
    );
    return target;
  }

  const mark = (target: InState) =>
    owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('post_destinations')
        .select('restore_held')
        .where('id', '=', target.destinationId)
        .executeTakeFirstOrThrow(),
    );

  async function setLive(target: InState): Promise<void> {
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ published_at: sql<Date>`now()` })
        .where('id', '=', target.destinationId)
        .execute(),
    );
  }

  it('needs the acknowledgement even after it failed, which then lifts the mark', async () => {
    const target = await marked('failed');
    const refused = await act(target, 'send-again', { mode: 'asap' });
    expect(refused.status).toBe(422);
    expect((await errorOf(refused)).details).toEqual([
      { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
    ]);
    expect(await mark(target)).toEqual({ restore_held: true });
    await ok(await act(target, 'send-again', { mode: 'asap', acknowledgeDuplicate: true }));
    expect(await stateOf(target)).toBe('scheduled');
    expect(await mark(target)).toEqual({ restore_held: false });
  });

  it('is canceled by a person, never by a key', async () => {
    const target = await marked('chain_next');
    await setLive(target);
    expect((await act(target, 'cancel', {}, key)).status).toBe(403);
    expect((await cancelPost(target, key)).status).toBe(409);
    expect(await stateOf(target)).toBe('retry_wait');
    await ok(await act(target, 'cancel'));
    expect(await stateOf(target)).toBe('canceled');
    expect(await mark(target)).toEqual({ restore_held: false });
  });

  it('takes no request to stop from a key while it is being checked', async () => {
    const target = await marked('verifying');
    const asked = () =>
      owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('post_destinations')
          .select(sql<boolean>`cancel_requested_at is not null`.as('stops'))
          .where('id', '=', target.destinationId)
          .executeTakeFirstOrThrow(),
      );
    expect((await cancelPost(target, key)).status).toBe(409);
    await setLive(target);
    expect((await act(target, 'cancel', {}, key)).status).toBe(403);
    expect(await asked()).toEqual({ stops: false });
    await ok(await cancelPost(target, ownerAuth));
    expect(await asked()).toEqual({ stops: true });
  });

  it.each([
    ['unscheduled', 'unschedule', {}],
    ['moved', 'reschedule', { scheduleLocal: '2099-01-08T09:00', scheduleTz: 'Europe/Bratislava' }],
  ])(
    'is not %s, by a person either, since nothing would warn of a duplicate',
    async (_, path, body) => {
      const target = await marked('scheduled');
      const { version } = await fetched(target.post);
      const response = await call('POST', `posts/${target.post.id}/${path}`, ownerAuth, {
        expectedVersion: version,
        ...body,
      });
      expect(response.status).toBe(409);
      expect(await errorOf(response)).toMatchObject({ code: 'destination_live' });
      expect(await stateOf(target)).toBe('scheduled');
      expect(await mark(target)).toEqual({ restore_held: true });
    },
  );
});

describe('RES-02 a past-due destination before the release', () => {
  async function pausedAs(reason: 'restore_quarantine' | 'operator' | null): Promise<void> {
    await owner.withActor(CLI, (trx) =>
      sql`insert into instance_state (instance_id, publishing_paused, paused_reason)
          values (gen_random_uuid(), ${reason !== null}, ${reason})
          on conflict (singleton) do update
             set publishing_paused = excluded.publishing_paused,
                 paused_reason = excluded.paused_reason`.execute(trx),
    );
  }

  afterEach(() => pausedAs(null));

  async function pastDue(): Promise<InState> {
    const target = await postIn('scheduled');
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set run_at = now() - interval '1 hour'
           where id = ${target.destinationId}`.execute(trx),
    );
    return target;
  }

  async function unschedule(target: InState, auth: Auth): Promise<number> {
    const { version } = await fetched(target.post);
    const path = `posts/${target.post.id}/unschedule`;
    return (await call('POST', path, auth, { expectedVersion: version })).status;
  }

  it('stays put after a restore, for a person and a key', async () => {
    const target = await pastDue();
    await pausedAs('restore_quarantine');
    expect(await unschedule(target, ownerAuth)).toBe(409);
    expect((await cancelPost(target, key)).status).toBe(409);
    expect(await stateOf(target)).toBe('scheduled');
    await ok(await cancelPost(target, ownerAuth));
    expect(await stateOf(target)).toBe('canceled');
  });

  it("can be moved during an operator's own pause", async () => {
    const target = await pastDue();
    await pausedAs('operator');
    expect(await unschedule(target, ownerAuth)).toBe(200);
  });

  it('that is not due yet can be moved after a restore', async () => {
    const target = await postIn('scheduled');
    await pausedAs('restore_quarantine');
    expect(await unschedule(target, ownerAuth)).toBe(200);
  });
});
