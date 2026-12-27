import { randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  accountB,
  CLI,
  call,
  errorOf,
  insertAccount,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { addMember, reauthenticatedHoursAgo, setPolicy } from '../../steps/approvals/testing.ts';
import { codeOf } from '../mcp/testing.ts';

import {
  connect,
  destinationOf,
  drafted,
  expireRefresh,
  grantCall,
  granted,
  listed,
  plan,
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

describe('granting to a connected agent', () => {
  it('lets the connection schedule and move its own post without an approval', async () => {
    const agent = await connect();
    const post = await drafted(agent);
    const refused = await plan(agent, 'schedule_approved_post', post, 120);
    expect(codeOf(refused)).toBe('approval_required');
    const [standing] = await granted(agent);
    expect(standing?.agent).toEqual({
      name: 'Chat agent',
      kind: 'oauth',
      ended: false,
      paused: false,
    });
    const placed = await plan(agent, 'schedule_approved_post', post, 120);
    expect(placed.isError).toBeUndefined();
    const moved = await plan(
      agent,
      'reschedule_post',
      placed.structuredContent as unknown as PostDto,
      180,
    );
    expect(moved.isError).toBeUndefined();
    expect(await destinationOf(post)).toMatchObject({ state: 'scheduled' });
  });

  it('refuses a connection that was not allowed to schedule', async () => {
    const response = await grantCall(await connect(['posts:draft']));
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.grantId', code: 'cannot_schedule' },
    ]);
  });

  it('refuses one whose redirect host was never recorded, in the database too', async () => {
    const agent = await connect();
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('access_grants')
        .set({ oauth_redirect_origin: null })
        .where('id', '=', agent.id)
        .execute(),
    );
    const response = await grantCall(agent);
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.grantId', code: 'reconnect_first' },
    ]);
    await expect(insertStanding(agent.id)).rejects.toThrow(/no recorded redirect host/);
  });

  it('refuses an ended connection and the built-in assistant, in the database too', async () => {
    const expired = await connect();
    await expireRefresh(expired);
    expect((await errorOf(await grantCall(expired))).details).toEqual([
      { path: 'body.grantId', code: 'not_found' },
    ]);
    await expect(insertStanding(expired.id)).rejects.toThrow(/live API key or connection/);
    const assistant = await owner.withActor(SYSTEM, (trx) =>
      trx
        .insertInto('access_grants')
        .values({
          workspace_id: workspaceId,
          kind: 'internal_ai',
          name: 'Assistant',
          sponsor_user_id: ownerId,
          scopes: ['posts:schedule'],
        })
        .returning('id')
        .executeTakeFirstOrThrow(),
    );
    await expect(insertStanding(assistant.id)).rejects.toThrow(/live API key or connection/);
  });
});

function insertStanding(grantId: string) {
  return owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
    trx
      .insertInto('standing_approvals')
      .values({
        workspace_id: workspaceId,
        grant_id: grantId,
        social_account_id: decodePublicId('socialAccount', accountA) ?? '',
        granted_by_user_id: ownerId,
        window_start: sql<Date>`now()`,
        window_end: sql<Date>`now() + interval '1 day'`,
        daily_cap: 1,
      })
      .execute(),
  );
}

describe('several channels in one step', () => {
  it('grants one for each channel, in the order asked', async () => {
    const agent = await connect();
    const items = await granted(agent, { channelIds: [accountB, accountA] });
    expect(items.map((item) => item.channelId)).toEqual([accountB, accountA]);
    expect(new Set(items.map((item) => item.id)).size).toBe(2);
    const first = items[0]?.id;
    expect((await call('POST', `standing-approvals/${first}/revoke`, ownerAuth)).status).toBe(204);
    expect((await listed(agent)).map((item) => item.channelId)).toEqual([accountA]);
  });

  it('grants none when one channel is refused, and names that channel', async () => {
    const agent = await connect();
    await granted(agent, { channelIds: [accountB] });
    const response = await grantCall(agent, { channelIds: [accountA, accountB] });
    expect(response.status).toBe(409);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.channelIds.1', code: 'already_granted' },
    ]);
    expect((await listed(agent)).map((item) => item.channelId)).toEqual([accountB]);
  });

  it('names a missing channel, and one the granter may not decide on', async () => {
    const agent = await connect();
    const missing = encodePublicId('socialAccount', randomUUID());
    const gone = await grantCall(agent, { channelIds: [accountA, missing] });
    expect(gone.status).toBe(422);
    expect((await errorOf(gone)).details).toEqual([
      { path: 'body.channelIds.1', code: 'not_found' },
    ]);
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: false });
    const own = await grantCall(agent);
    expect(own.status).toBe(403);
    expect((await errorOf(own)).details).toEqual([
      { path: 'body.channelIds.0', code: 'self_approval' },
    ]);
    expect(await listed(agent)).toEqual([]);
  });

  it('names a channel outside the scope of the person who grants, and grants none', async () => {
    const member = await addMember('grants-one-channel', true);
    await owner.withActor(CLI, async (trx) => {
      await trx
        .updateTable('memberships')
        .set({ resource_scope: 'restricted' })
        .where('user_id', '=', member.id)
        .execute();
      await trx
        .insertInto('access_scopes')
        .values({
          workspace_id: workspaceId,
          user_id: member.id,
          social_account_id: decodePublicId('socialAccount', accountA) ?? '',
        })
        .execute();
    });
    const agent = await connect();
    const both = await grantCall(agent, { channelIds: [accountA, accountB] }, member.auth);
    expect(both.status).toBe(403);
    expect((await errorOf(both)).details).toEqual([
      { path: 'body.channelIds.1', code: 'out_of_scope' },
    ]);
    expect(await listed(agent)).toEqual([]);
    expect((await grantCall(agent, {}, member.auth)).status).toBe(201);
  });

  it('names the channel whose policy asks for more approvals, and grants none', async () => {
    const strict = await insertAccount('standing-strict');
    await owner.withActor(CLI, async (trx) => {
      const { id } = await trx
        .insertInto('brands')
        .values({ workspace_id: workspaceId, name: 'Strict', slug: 'strict' })
        .returning('id')
        .executeTakeFirstOrThrow();
      await trx
        .insertInto('approval_policies')
        .values({
          workspace_id: workspaceId,
          brand_id: id,
          mode: 'required',
          required_approvals: 2,
          allow_self_approval: true,
        })
        .execute();
      await trx
        .updateTable('social_accounts')
        .set({ brand_id: id })
        .where('id', '=', decodePublicId('socialAccount', strict) ?? '')
        .execute();
    });
    const agent = await connect();
    const response = await grantCall(agent, { channelIds: [accountA, strict] });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.channelIds.1', code: 'policy_needs_more_approvals' },
    ]);
    expect(await listed(agent)).toEqual([]);
  });

  it('asks for a recent sign-in', async () => {
    const agent = await connect();
    await reauthenticatedHoursAgo(ownerId, 13);
    const response = await grantCall(agent);
    await reauthenticatedHoursAgo(ownerId, 0);
    expect(response.status).toBe(403);
    expect((await errorOf(response)).details).toMatchObject([{ code: 'reauth_required' }]);
    expect(await listed(agent)).toEqual([]);
  });

  it('lists every live one, however many there are', async () => {
    const agent = await connect();
    const accounts: string[] = [];
    for (let n = 0; n < 201; n++) accounts.push(await insertAccount(`standing-many-${n}`));
    for (let from = 0; from < accounts.length; from += 50) {
      await granted(agent, { channelIds: accounts.slice(from, from + 50) });
    }
    const channels = (await listed(agent)).map((item) => item.channelId);
    expect(channels.sort()).toEqual(accounts.sort());
  });

  it('answers two grants at the same moment with one conflict', async () => {
    const agent = await connect();
    const statuses = (await Promise.all([grantCall(agent), grantCall(agent)])).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409]);
  });

  it('refuses the same channel twice', async () => {
    const response = await grantCall(await connect(), { channelIds: [accountA, accountA] });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.channelIds.1', code: 'duplicate' },
    ]);
  });
});
