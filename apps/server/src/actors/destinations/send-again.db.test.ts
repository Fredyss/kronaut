import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  create,
  draft,
  errorOf,
  fetched,
  insertGrant,
  owner,
  ownerId,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { insertSends } from '../../records/sends/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../steps/approvals/testing.ts';
import { sendsOf } from '../../steps/publish/testing.ts';
import {
  act,
  auditsOf,
  destinationRow,
  type InState,
  internalDestination,
  moveTo,
  type Needed,
  ok,
} from './testing.ts';

let test: TestDatabase;
let approver: Member;
let key: Auth;
let standingKey: Auth;

const SCOPES = ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'];

async function approveAhead(): Promise<void> {
  const { id } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await trx
      .insertInto('standing_approvals')
      .values({
        workspace_id: workspaceId,
        grant_id: id,
        social_account_id: decodePublicId('socialAccount', accountA) ?? '',
        granted_by_user_id: ownerId,
        window_start: sql<Date>`now()`,
        window_end: sql<Date>`now() + interval '7 days'`,
        daily_cap: 5,
      })
      .execute();
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('approver', true);
  key = await insertGrant({ scopes: SCOPES });
  standingKey = await insertGrant({ scopes: SCOPES });
  await approveAhead();
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({
    mode: 'none',
    required_approvals: 1,
    allow_self_approval: true,
    reschedule_tolerance_min: 0,
  });
});

const SLOT = {
  scheduleLocal: `${Temporal.Now.plainDateISO(TZ).add({ days: 2 }).toString()}T09:00`,
  scheduleTz: TZ,
};

async function approvedThen(state: Needed): Promise<InState> {
  const post = await requested(await create(key, draft()), { schedule: SLOT }, key);
  await decided(await openRequestOf(post), 'approve', approver.auth);
  const approved = await fetched(post);
  await ok(await scheduleCall(approved, { mode: 'instant', ...SLOT }, key));
  const destinationId = await internalDestination(approved);
  await moveTo(destinationId, state);
  const { version } = await destinationRow(destinationId);
  return { post, destinationId, publicId: approved.destinations[0]?.id ?? '', version };
}

async function coveredThen(
  state: Needed,
  items: readonly ('confirmed' | 'unconfirmed' | 'failed')[],
): Promise<InState> {
  const post = await create(standingKey, draft());
  await ok(await scheduleCall(post, { mode: 'instant', ...SLOT }, standingKey));
  const destinationId = await internalDestination(post);
  if (items.length > 0) {
    await owner.withActor(SYSTEM, async (trx) => {
      await trx
        .insertInto('destination_items')
        .values(
          items.map((item, position) => ({
            workspace_id: workspaceId,
            destination_id: destinationId,
            position,
            role: position === 0 ? 'main' : 'thread',
            state: item,
            send_started_at: new Date(),
            remote_id: item === 'confirmed' ? `r-${position}` : null,
          })),
        )
        .execute();
      await insertSends(trx, destinationId, items);
    });
  }
  await moveTo(destinationId, state);
  const { version } = await destinationRow(destinationId);
  return { post, destinationId, publicId: post.destinations[0]?.id ?? '', version };
}

function sendAgain(target: InState, more: object, auth?: Auth): Promise<Response> {
  return act(target, 'send-again', { mode: 'instant', ...SLOT, ...more }, auth);
}

describe('the duplicate acknowledgement comes from a person', () => {
  it.each([true, false])('refuses a key that sends it as %s', async (acknowledgeDuplicate) => {
    const target = await approvedThen('unconfirmed');
    const response = await sendAgain(target, { acknowledgeDuplicate }, key);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({ code: 'forbidden' });
    const row = await destinationRow(target.destinationId);
    expect(row).toMatchObject({ state: 'unconfirmed', version: target.version });
    expect(await auditsOf(target.destinationId)).not.toContainEqual(
      expect.objectContaining({ action: 'destination.resent' }),
    );
  });

  it('refuses it from a key under a standing approval', async () => {
    const target = await coveredThen('unconfirmed', []);
    const response = await sendAgain(target, { acknowledgeDuplicate: true }, standingKey);
    expect(response.status).toBe(403);
    expect(await errorOf(response)).toMatchObject({ code: 'forbidden' });
    expect((await destinationRow(target.destinationId)).state).toBe('unconfirmed');
  });

  it('asks for it when a part of a blocked destination may be live', async () => {
    const target = await coveredThen('blocked', ['confirmed', 'unconfirmed']);
    const response = await sendAgain(target, {}, standingKey);
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
    ]);
  });

  it('isn’t needed from a key that finishes a partly published destination (ADR-0085)', async () => {
    const target = await coveredThen('blocked', ['confirmed', 'failed']);
    await ok(await sendAgain(target, {}, standingKey));
    expect((await destinationRow(target.destinationId)).state).toBe('scheduled');
  });

  it('answers a key that leaves it out with duplicate_risk', async () => {
    const response = await sendAgain(await approvedThen('unconfirmed'), {}, key);
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' },
    ]);
  });

  it('takes it from a signed-in person', async () => {
    const target = await approvedThen('unconfirmed');
    await ok(await sendAgain(target, { acknowledgeDuplicate: true }));
    expect((await destinationRow(target.destinationId)).state).toBe('scheduled');
  });

  it('names the send that a person agreed to repeat, for an unconfirmed and a blocked one', async () => {
    for (const items of [['unconfirmed'], ['confirmed', 'unconfirmed']] as const) {
      const target = await approvedThen(items.length === 1 ? 'unconfirmed' : 'blocked');
      await owner.withActor(SYSTEM, (trx) => insertSends(trx, target.destinationId, items));
      const open = (await sendsOf(owner, target.destinationId)).find((s) => s.state === 'open');
      await ok(await sendAgain(target, { acknowledgeDuplicate: true }));
      const agreed = await owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('post_destinations')
          .select('resend_send_id')
          .where('id', '=', target.destinationId)
          .executeTakeFirstOrThrow(),
      );
      expect(agreed.resend_send_id).toBe(open?.send_id);
      expect(open?.send_id).toEqual(expect.any(String));
    }
  });

  it('isn’t needed from a key when nothing may be live', async () => {
    const target = await approvedThen('failed');
    await ok(await sendAgain(target, {}, key));
    expect((await destinationRow(target.destinationId)).state).toBe('scheduled');
  });
});
