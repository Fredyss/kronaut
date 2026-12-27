import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  accountA,
  accountB,
  app,
  CLI,
  call,
  db,
  jobRunAt,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { revokeDeadGrants } from '../../identity/auth/oauth/connected/dead-grants.ts';
import {
  authorizeParams,
  consentAt,
  pkce,
  redeemAt,
  redirectCode,
  registerAgent,
} from '../../identity/auth/oauth/testing.ts';
import { notificationsFor, setPolicy } from '../../steps/approvals/testing.ts';
import { codeOf } from '../mcp/testing.ts';
import { connectionEndedTask } from './connection-ended.ts';

import {
  allowAgain,
  connect,
  destinationOf,
  disconnect,
  drafted,
  endedJobs,
  endedNotices,
  expireRefresh,
  giveUpToken,
  grantCall,
  granted,
  listed,
  newestGrantOf,
  partWaits,
  plan,
  reuseRefreshToken,
  SCOPES,
  scheduledPost,
  settle,
  silent,
  voidedBy,
} from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

function failingCall(broken: number): typeof db {
  let calls = 0;
  return {
    ...db,
    withTenant: ((...args: Parameters<typeof db.withTenant>) => {
      calls += 1;
      if (calls === broken) return Promise.reject(new Error('broken'));
      return db.withTenant(...args);
    }) as typeof db.withTenant,
  };
}

describe('when a connection ends', () => {
  it('ends at once on a disconnect, then its posts lose their cover and name who did it', async () => {
    const agent = await connect();
    const standings = await granted(agent);
    const post = await scheduledPost(agent);
    expect((await disconnect(agent)).status).toBe(204);
    expect((await listed(agent)).map((item) => item.agent.ended)).toEqual([true]);
    expect((await endedJobs(agent)).map((job) => job.payload.endedBy)).toEqual([ownerId]);
    await settle(agent);
    const destination = await destinationOf(post);
    expect(destination).toMatchObject({ state: 'draft', state_reason: 'approval_voided' });
    expect(await voidedBy(destination.id)).toEqual([
      {
        ...{ actor_kind: 'user', actor_id: ownerId, surface: 'worker' },
        ...{ decision: 'allow', policy_version: expect.any(Number) },
      },
    ]);
    expect(await notificationsFor(ownerId, 'standing_approval.voided', post)).toHaveLength(1);
    expect(await endedNotices(standings)).toEqual([]);
    expect(await listed(agent)).toEqual([]);
  });

  it('leaves a post that a restore holds where it is, for the worker to block (RES-02)', async () => {
    const agent = await connect();
    await granted(agent);
    const post = await scheduledPost(agent);
    const { id } = await destinationOf(post);
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ restore_held: true })
        .where('id', '=', id)
        .execute(),
    );
    const moved = await call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
      expectedVersion: post.version,
      scheduleLocal: '2099-01-08T09:00',
      scheduleTz: 'Europe/Bratislava',
    });
    expect(moved.status).toBe(409);
    expect((await disconnect(agent)).status).toBe(204);
    await settle(agent);
    expect(await destinationOf(post)).toMatchObject({ state: 'scheduled' });
  });

  it('tells the granter once when the app itself ended it, even with nothing scheduled', async () => {
    const agent = await connect();
    const standings = await granted(agent, { channelIds: [accountA, accountB] });
    expect((await giveUpToken(agent)).status).toBe(200);
    await settle(agent);
    await settle(agent);
    expect(await endedNotices(standings)).toHaveLength(2);
  });

  it('counts an expired one as ended before the sweep, for schedules and moves', async () => {
    const agent = await connect();
    await granted(agent);
    const placed = await scheduledPost(agent);
    const waiting = await drafted(agent);
    await expireRefresh(agent);
    expect(codeOf(await plan(agent, 'schedule_approved_post', waiting, 120))).toBe(
      'approval_required',
    );
    expect(codeOf(await plan(agent, 'reschedule_post', placed, 180))).toBe('approval_required');
    expect(await destinationOf(placed)).toMatchObject({ state: 'scheduled' });
    expect((await listed(agent)).map((item) => item.agent.ended)).toEqual([true]);
  });

  it('is swept once expired, and the sweep repeats a cover that was left behind', async () => {
    const agent = await connect();
    const standings = await granted(agent);
    const post = await scheduledPost(agent);
    await expireRefresh(agent);
    await revokeDeadGrants({ db, logger: silent });
    expect((await endedJobs(agent)).map((job) => job.key)).toEqual([
      `connection-ended:${agent.id}`,
    ]);
    await revokeDeadGrants({ db, logger: silent });
    expect((await endedJobs(agent)).map((job) => job.key)).toEqual([
      `connection-cover:${agent.id}`,
      `connection-ended:${agent.id}`,
    ]);
    await settle(agent);
    expect(await destinationOf(post)).toMatchObject({ state: 'draft' });
    expect(await endedNotices(standings)).toHaveLength(1);
  });

  it('ends an expired connection even when the sweep fails to repeat what was left over', async () => {
    const agent = await connect();
    await granted(agent);
    await expireRefresh(agent);
    const sweep = revokeDeadGrants({ db: failingCall(1), logger: silent });
    await expect(sweep).rejects.toThrow(/"failed":1/);
    expect((await endedJobs(agent)).map((job) => job.key)).toEqual([
      `connection-ended:${agent.id}`,
    ]);
  });

  it.each([
    ['the notice', 1, 'draft'],
    ['taking the cover', 2, 'scheduled'],
  ])('stays ended while %s fails, and a retry finishes both', async (_, broken, state) => {
    const agent = await connect();
    const standings = await granted(agent);
    const post = await scheduledPost(agent);
    await giveUpToken(agent);
    const [job] = await endedJobs(agent);
    const attempt = { job: { attempts: 1, max_attempts: 10 } } as JobHelpers;
    const failed = connectionEndedTask({ db: failingCall(broken), logger: silent })(
      job?.payload,
      attempt,
    );
    await expect(failed).rejects.toThrow('broken');
    expect((await grantCall(agent)).status).toBe(422);
    expect(await destinationOf(post)).toMatchObject({ state });
    await connectionEndedTask({ db, logger: silent })(job?.payload, attempt);
    expect(await destinationOf(post)).toMatchObject({ state: 'draft' });
    expect(await endedNotices(standings)).toHaveLength(1);
  });

  it.each([
    ['is allowed again by the same person', allowAgain],
    ['uses a refresh token twice', reuseRefreshToken],
  ])('loses its cover, with one notice, when the app %s', async (_, end) => {
    const agent = await connect();
    const standings = await granted(agent);
    const post = await scheduledPost(agent);
    await end(agent);
    expect((await endedJobs(agent)).map((job) => job.payload.endedBy)).toEqual([null]);
    await revokeDeadGrants({ db, logger: silent });
    expect((await endedJobs(agent)).map((job) => job.payload.endedBy)).toEqual([null, null]);
    await settle(agent);
    const destination = await destinationOf(post);
    expect(destination).toMatchObject({ state: 'draft', state_reason: 'approval_voided' });
    expect(await voidedBy(destination.id)).toEqual([
      {
        ...{ actor_kind: 'system', actor_id: null, surface: 'worker' },
        ...{ decision: null, policy_version: null },
      },
    ]);
    expect(await endedNotices(standings)).toHaveLength(1);
  });

  it('loses its cover when its sign-in code is used twice', async () => {
    const clientId = await registerAgent(app);
    const { verifier, challenge } = pkce();
    const cookie = ('cookie' in ownerAuth ? ownerAuth.cookie : '') ?? '';
    const params = authorizeParams(clientId, workspaceId, challenge);
    const consent = await consentAt(app, cookie, workspaceId, { ...params, scopes: SCOPES });
    const { redirectUrl } = (await consent.json()) as { redirectUrl: string };
    const fields = { clientId, code: redirectCode(redirectUrl), verifier };
    expect((await redeemAt(app, fields)).status).toBe(200);
    const id = await newestGrantOf(clientId);
    const standings = await granted({ publicId: encodePublicId('grant', id) });
    expect((await redeemAt(app, fields)).status).toBe(400);
    await settle({ id });
    expect(await endedNotices(standings)).toHaveLength(1);
  });

  it('stops the waiting part of a live post, and the sweep repeats one left behind', async () => {
    const agent = await connect();
    await granted(agent);
    const post = await scheduledPost(agent);
    await partWaits(post);
    await disconnect(agent);
    await revokeDeadGrants({ db, logger: silent });
    expect((await endedJobs(agent)).map((job) => job.key)).toEqual([
      `connection-cover:${agent.id}`,
      `connection-ended:${agent.id}`,
    ]);
    await settle(agent);
    expect(await destinationOf(post)).toMatchObject({
      state: 'blocked',
      state_reason: 'policy_denied',
    });
    const { id } = await destinationOf(post);
    expect(await jobRunAt(id)).toBeUndefined();
    const events = await owner.withActor(SYSTEM, (trx) =>
      trx.selectFrom('webhook_events').select('type').where('subject_id', '=', id).execute(),
    );
    expect(events).toEqual([{ type: 'destination.blocked' }]);
  });

  it('starts the new connection of the same app without one', async () => {
    const old = await connect();
    await granted(old);
    const again = await allowAgain(old);
    expect(again.id).not.toBe(old.id);
    expect(await listed(again)).toEqual([]);
    expect(codeOf(await plan(again, 'schedule_approved_post', await drafted(again), 120))).toBe(
      'approval_required',
    );
  });

  it('leaves the standing approval of another live connection alone', async () => {
    const [ended, live] = [await connect(), await connect()];
    await granted(ended);
    await granted(live);
    const post = await scheduledPost(live);
    await disconnect(ended);
    await settle(ended);
    expect(await destinationOf(post)).toMatchObject({ state: 'scheduled' });
    expect((await listed(live)).map((item) => item.agent.ended)).toEqual([false]);
  });
});
