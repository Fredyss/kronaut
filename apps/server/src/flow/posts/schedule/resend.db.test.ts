import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { insertSend } from '../../../records/sends/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { sendsOf } from '../../../steps/publish/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  type Auth,
  call,
  create,
  draft,
  errorOf,
  fake,
  fetched,
  grantAuth,
  inMinutes,
  internal,
  owner,
  ownerAuth,
  publishNow,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../testing.ts';

let test: TestDatabase;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('resend-approver', true);
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const slot = (minutes = 120) => ({ scheduleLocal: inMinutes(minutes), scheduleTz: TZ });
const KNOWN = { acknowledgeDuplicate: true };

function destinationOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'state', 'state_reason', 'resend_send_id'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

async function opened(post: PostDto): Promise<string> {
  const { id } = await destinationOf(post);
  return await owner.withActor(SYSTEM, (trx) => insertSend(trx, id, { state: 'open' }));
}

async function inDoubt() {
  const post = await create(ownerAuth, draft());
  return { post, sendId: await opened(post) };
}

async function answered(response: Response): Promise<PostDto> {
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

async function agreed() {
  const { post, sendId } = await inDoubt();
  const response = await scheduleCall(post, { mode: 'instant', ...slot(), ...KNOWN });
  return { post: await answered(response), sendId };
}

function act(post: PostDto, action: string, body: object = {}, auth?: Auth): Promise<Response> {
  const payload = { expectedVersion: post.version, ...body };
  return call('POST', `posts/${post.id}/${action}`, auth ?? ownerAuth, payload);
}

async function expectRisk(response: Response): Promise<void> {
  expect(response.status).toBe(422);
  expect((await errorOf(response)).details).toEqual([
    { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
  ]);
}

async function lastAudit(post: PostDto) {
  const { id } = await destinationOf(post);
  return await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select('args_summary')
      .where('resource_id', '=', id)
      .orderBy('occurred_at', 'desc')
      .executeTakeFirstOrThrow(),
  );
}

describe('scheduling a destination that may already be live', () => {
  it.each([{ mode: 'instant', ...slot() }, { mode: 'asap' }])(
    'asks a person first in mode $mode',
    async (body) => {
      const { post } = await inDoubt();
      await expectRisk(await scheduleCall(post, body));
      await expectRisk(await scheduleCall(post, { ...body, acknowledgeDuplicate: false }));
      expect(await destinationOf(post)).toMatchObject({ state: 'draft', resend_send_id: null });
    },
  );

  it('binds the yes to the one open send and writes it down', async () => {
    const { post, sendId } = await agreed();
    expect(await destinationOf(post)).toMatchObject({
      state: 'scheduled',
      resend_send_id: sendId,
    });
    expect((await lastAudit(post)).args_summary).toMatchObject({ resend_of: sendId });
  });

  it('takes no yes from a key', async () => {
    const { post } = await inDoubt();
    for (const acknowledgeDuplicate of [true, false]) {
      const body = { mode: 'instant', ...slot(), acknowledgeDuplicate };
      const response = await scheduleCall(post, body, grantAuth);
      expect(response.status).toBe(403);
      expect(await errorOf(response)).toMatchObject({ code: 'forbidden' });
    }
    await expectRisk(await scheduleCall(post, { mode: 'instant', ...slot() }, grantAuth));
  });

  it.each([true, false])('takes no yes with a request for approval (%s)', async (value) => {
    const { post } = await inDoubt();
    const body = { expectedVersion: post.version, acknowledgeDuplicate: value };
    const path = `posts/${post.id}/approval-requests`;
    expect((await call('POST', path, ownerAuth, body)).status).toBe(400);
  });

  it('stores nothing when nothing is in doubt', async () => {
    const post = await create(ownerAuth, draft());
    const done = await answered(await scheduleCall(post, { mode: 'instant', ...slot(), ...KNOWN }));
    expect(await destinationOf(done)).toMatchObject({ resend_send_id: null });
    expect((await lastAudit(done)).args_summary).not.toHaveProperty('resend_of');
  });
});

describe('an agreed re-send', () => {
  it('goes out once, and the next one needs a new yes', async () => {
    const { post, sendId } = await agreed();
    const { id } = await destinationOf(post);
    const before = fake.calls.length;
    fake.script({ kind: 'crash_after_public' });
    await publishNow(id);
    expect(fake.calls.length).toBe(before + 1);
    const [record] = await sendsOf(owner, id);
    expect(record).toMatchObject({ state: 'open', resent: true });
    expect(record?.send_id).not.toBe(sendId);
    expect((await destinationOf(post)).state).not.toBe('scheduled');
  });

  it('stays when only the time moves, also when a key moves it', async () => {
    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
    const asked = await requested(await create(ownerAuth, draft()));
    const sendId = await opened(asked);
    await decided(await openRequestOf(asked), 'approve', approver.auth);
    const known = { mode: 'instant', ...slot(), ...KNOWN };
    const post = await answered(await scheduleCall(await fetched(asked), known));
    const moved = await answered(await act(post, 'reschedule', slot(180)));
    expect(await destinationOf(moved)).toMatchObject({ resend_send_id: sendId });
    await answered(await act(moved, 'reschedule', slot(240), grantAuth));
    expect(await destinationOf(moved)).toMatchObject({ resend_send_id: sendId });
  });

  it('ends when another send is open by the time it moves', async () => {
    const { post } = await agreed();
    const { id } = await destinationOf(post);
    await owner.withActor(SYSTEM, async (trx) => {
      await trx.deleteFrom('destination_sends').where('destination_id', '=', id).execute();
      await insertSend(trx, id, { state: 'open' });
    });
    await expectRisk(await act(post, 'reschedule', slot(180)));
    await answered(await act(post, 'reschedule', { ...slot(180), ...KNOWN }));
  });

  it('is not given by a key that moves the time', async () => {
    const { post } = await agreed();
    const response = await act(post, 'reschedule', { ...slot(180), ...KNOWN }, grantAuth);
    expect(response.status).toBe(403);
  });

  it('ends when the post goes back to draft, so scheduling it asks again', async () => {
    const { post } = await agreed();
    const back = await answered(await act(post, 'unschedule'));
    expect(await destinationOf(back)).toMatchObject({ state: 'draft', resend_send_id: null });
    await expectRisk(await scheduleCall(back, { mode: 'instant', ...slot() }));
  });

  it('ends with a cancel', async () => {
    const { post } = await agreed();
    await answered(await act(post, 'cancel'));
    expect(await destinationOf(post)).toMatchObject({ state: 'canceled', resend_send_id: null });
  });

  it('ends with a restore', async () => {
    const { post } = await agreed();
    await owner.withActor({ kind: 'cli' }, (trx) => sql`select restore_end_resends()`.execute(trx));
    expect(await destinationOf(post)).toMatchObject({
      state: 'scheduled',
      resend_send_id: null,
    });
  });
});
