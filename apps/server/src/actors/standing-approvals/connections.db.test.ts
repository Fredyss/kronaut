import { randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  app,
  BASE,
  call,
  db,
  doc,
  errorOf,
  inMinutes,
  internal,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { revokeDeadGrants } from '../../identity/auth/oauth/connected/dead-grants.ts';
import { connectAgent } from '../../identity/auth/oauth/testing.ts';
import { notificationsFor, setPolicy } from '../../steps/approvals/testing.ts';
import { callTool, codeOf } from '../mcp/testing.ts';
import { connectionEndedTask, settleEndedConnection } from './connection-ended.ts';

const SCOPES = ['posts:draft', 'posts:submit', 'posts:schedule'];
const silent = pino({ level: 'silent' });

let test: TestDatabase;

interface Agent {
  readonly auth: Auth;
  readonly id: string;
  readonly publicId: string;
  readonly clientId: string;
  readonly refreshToken: string;
}

interface Standing {
  readonly id: string;
  readonly channelId: string;
  readonly agent: { readonly name: string; readonly kind: string; readonly ended: boolean };
}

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

async function connect(scopes: readonly string[] = SCOPES): Promise<Agent> {
  const cookie = 'cookie' in ownerAuth ? ownerAuth.cookie : '';
  const connection = await connectAgent(app, cookie ?? '', workspaceId, scopes);
  const { id } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants as g')
      .innerJoin('oauth_clients as c', 'c.id', 'g.oauth_client_id')
      .select('g.id')
      .where('c.client_id', '=', connection.clientId)
      .executeTakeFirstOrThrow(),
  );
  return {
    auth: { bearer: connection.accessToken },
    id,
    publicId: encodePublicId('grant', id),
    clientId: connection.clientId,
    refreshToken: connection.refreshToken,
  };
}

function grantCall(agent: Agent, body: object = {}) {
  return call('POST', 'standing-approvals', ownerAuth, {
    grantId: agent.publicId,
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant()
      .add({ hours: 24 * 7 })
      .toString(),
    ...body,
  });
}

async function granted(agent: Agent, body: object = {}): Promise<Standing[]> {
  const response = await grantCall(agent, body);
  expect(response.status).toBe(201);
  return ((await response.json()) as { items: Standing[] }).items;
}

async function listed(agent: Agent): Promise<Standing[]> {
  const response = await call(
    'GET',
    `standing-approvals?live=true&grant=${agent.publicId}`,
    ownerAuth,
  );
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: Standing[] }).items;
}

async function drafted(agent: Agent): Promise<PostDto> {
  const result = await callTool(agent.auth, 'draft_campaign', {
    body: {
      items: [{ doc: doc('Ahoj') }],
      destinations: [{ accountId: accountA, publishType: 'post' }],
    },
    idempotencyKey: randomUUID(),
  });
  expect(result.isError).toBeUndefined();
  return result.structuredContent as unknown as PostDto;
}

function plan(agent: Agent, tool: string, post: PostDto, minutes: number) {
  const when = { scheduleLocal: inMinutes(minutes), scheduleTz: TZ };
  return callTool(agent.auth, tool, {
    postId: post.id,
    body: {
      expectedVersion: post.version,
      ...(tool === 'schedule_approved_post' ? { mode: 'instant' } : {}),
      ...when,
    },
    idempotencyKey: randomUUID(),
  });
}

async function scheduledPost(agent: Agent): Promise<PostDto> {
  const result = await plan(agent, 'schedule_approved_post', await drafted(agent), 120);
  expect(result.isError).toBeUndefined();
  return result.structuredContent as unknown as PostDto;
}

function destinationOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'state', 'state_reason'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

function expireRefresh(agent: Agent) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('grant_tokens')
      .set({ expires_at: sql`now() - interval '1 second'` })
      .where('grant_id', '=', agent.id)
      .where('kind', '=', 'refresh')
      .execute(),
  );
}

interface EndedJob {
  readonly key: string;
  readonly payload: Parameters<typeof settleEndedConnection>[1];
}

async function endedJobs(agent: Agent): Promise<EndedJob[]> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    sql<EndedJob>`
      select j.key, p.payload from graphile_worker.jobs j
        join graphile_worker._private_jobs p on p.id = j.id
       where j.key like ${`%:${agent.id}`} order by j.key`.execute(trx),
  );
  return result.rows;
}

async function settle(agent: Agent): Promise<void> {
  for (const job of await endedJobs(agent)) await settleEndedConnection(db, job.payload);
}

function endedNotices(standings: readonly Standing[]) {
  const keys = standings.map(
    ({ id }) => `standing_agent_ended:${decodePublicId('standingApproval', id)}`,
  );
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('notifications')
      .select(['user_id', 'dedupe_key'])
      .where('dedupe_key', 'in', keys)
      .execute(),
  );
}

function disconnect(agent: Agent) {
  return call('POST', `agent-auth/connected/${agent.publicId}/revoke`, ownerAuth);
}

function giveUpToken(agent: Agent) {
  return app.request(`${BASE}/v1/agent-auth/revoke`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: agent.clientId, token: agent.refreshToken }).toString(),
  });
}

describe('granting to a connected agent', () => {
  it('lets the connection schedule and move its own post without an approval', async () => {
    const agent = await connect();
    const post = await drafted(agent);
    const refused = await plan(agent, 'schedule_approved_post', post, 120);
    expect(codeOf(refused)).toBe('approval_required');
    const [standing] = await granted(agent);
    expect(standing?.agent).toEqual({ name: 'Chat agent', kind: 'oauth', ended: false });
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
        .set({ oauth_redirect_host: null })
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

  it('refuses the same channel twice', async () => {
    const response = await grantCall(await connect(), { channelIds: [accountA, accountA] });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.channelIds.1', code: 'duplicate' },
    ]);
  });
});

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
    const audits = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['actor_kind', 'actor_id', 'surface'])
        .where('resource_id', '=', destination.id)
        .where('action', '=', 'destination.approval_voided')
        .execute(),
    );
    expect(audits).toEqual([{ actor_kind: 'user', actor_id: ownerId, surface: 'ui' }]);
    expect(await notificationsFor(ownerId, 'standing_approval.voided', post)).toHaveLength(1);
    expect(await endedNotices(standings)).toEqual([]);
    expect(await listed(agent)).toEqual([]);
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

  it('stays ended while taking the cover fails, and a retry takes it', async () => {
    const agent = await connect();
    await granted(agent);
    const post = await scheduledPost(agent);
    await giveUpToken(agent);
    const [job] = await endedJobs(agent);
    let calls = 0;
    const failing = {
      ...db,
      withTenant: ((...args: Parameters<typeof db.withTenant>) => {
        calls += 1;
        if (calls === 2) return Promise.reject(new Error('the cover stays'));
        return db.withTenant(...args);
      }) as typeof db.withTenant,
    };
    const attempt = { job: { attempts: 1, max_attempts: 10 } } as JobHelpers;
    const failed = connectionEndedTask({ db: failing, logger: silent })(job?.payload, attempt);
    await expect(failed).rejects.toThrow('the cover stays');
    expect((await listed(agent)).map((item) => item.agent.ended)).toEqual([true]);
    expect(await destinationOf(post)).toMatchObject({ state: 'scheduled' });
    await connectionEndedTask({ db, logger: silent })(job?.payload, attempt);
    expect(await destinationOf(post)).toMatchObject({ state: 'draft' });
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
