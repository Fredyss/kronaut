import { randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  app,
  BASE,
  call,
  db,
  doc,
  inMinutes,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { connectClient, registerAgent } from '../../identity/auth/oauth/testing.ts';
import { callTool } from '../mcp/testing.ts';
import { settleEndedConnection } from './connection-ended.ts';

export const SCOPES = ['posts:draft', 'posts:submit', 'posts:schedule'];
export const silent = pino({ level: 'silent' });

export interface Agent {
  readonly auth: Auth;
  readonly id: string;
  readonly publicId: string;
  readonly clientId: string;
  readonly refreshToken: string;
}

export interface Standing {
  readonly id: string;
  readonly channelId: string;
  readonly agent: { readonly name: string; readonly kind: string; readonly ended: boolean };
}

export async function newestGrantOf(clientId: string): Promise<string> {
  const { id } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants as g')
      .innerJoin('oauth_clients as c', 'c.id', 'g.oauth_client_id')
      .select('g.id')
      .where('c.client_id', '=', clientId)
      .orderBy('g.id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  return id;
}

export async function connect(
  scopes: readonly string[] = SCOPES,
  known: string | null = null,
): Promise<Agent> {
  const cookie = ('cookie' in ownerAuth ? ownerAuth.cookie : '') ?? '';
  const clientId = known ?? (await registerAgent(app));
  const connection = await connectClient(app, cookie, workspaceId, { clientId, scopes });
  const id = await newestGrantOf(clientId);
  return {
    auth: { bearer: connection.accessToken },
    id,
    publicId: encodePublicId('grant', id),
    clientId: connection.clientId,
    refreshToken: connection.refreshToken,
  };
}

export function grantCall(
  agent: Pick<Agent, 'publicId'>,
  body: object = {},
  auth: Auth = ownerAuth,
) {
  return call('POST', 'standing-approvals', auth, {
    grantId: agent.publicId,
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant()
      .add({ hours: 24 * 7 })
      .toString(),
    ...body,
  });
}

export async function granted(
  agent: Pick<Agent, 'publicId'>,
  body: object = {},
): Promise<Standing[]> {
  const response = await grantCall(agent, body);
  expect(response.status).toBe(201);
  return ((await response.json()) as { items: Standing[] }).items;
}

export async function listed(agent: Agent): Promise<Standing[]> {
  const response = await call(
    'GET',
    `standing-approvals?live=true&grant=${agent.publicId}`,
    ownerAuth,
  );
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: Standing[] }).items;
}

export async function drafted(agent: Agent): Promise<PostDto> {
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

export function plan(agent: Agent, tool: string, post: PostDto, minutes: number) {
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

export async function scheduledPost(agent: Agent): Promise<PostDto> {
  const result = await plan(agent, 'schedule_approved_post', await drafted(agent), 120);
  expect(result.isError).toBeUndefined();
  return result.structuredContent as unknown as PostDto;
}

export function destinationOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['id', 'state', 'state_reason'])
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

export async function partWaits(post: PostDto): Promise<void> {
  const { id } = await destinationOf(post);
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`update post_destinations set state = 'publishing', lease_until = now(),
                 claimed_attempt_id = gen_random_uuid(), version = version + 1
               where id = ${id}`.execute(trx);
    await sql`update post_destinations set state = 'retry_wait', state_reason = 'part_waiting',
                 lease_until = null, published_at = now(), remote_id = 'live-1', version = version + 1
               where id = ${id}`.execute(trx);
    await sql`insert into destination_items (workspace_id, destination_id, position, role, state,
                remote_id, send_started_at, confirmed_at, delay_minutes)
              values (${workspaceId}, ${id}, 0, 'main', 'confirmed', 'live-1', now(), now(), null),
                     (${workspaceId}, ${id}, 1, 'thread', 'pending', null, null, null, 30)`.execute(
      trx,
    );
  });
}

export function expireRefresh(agent: Agent) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('grant_tokens')
      .set({ expires_at: sql`now() - interval '1 second'` })
      .where('grant_id', '=', agent.id)
      .where('kind', '=', 'refresh')
      .execute(),
  );
}

export interface EndedJob {
  readonly key: string;
  readonly payload: Parameters<typeof settleEndedConnection>[1];
}

export async function endedJobs(agent: Pick<Agent, 'id'>): Promise<EndedJob[]> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    sql<EndedJob>`
      select j.key, p.payload from graphile_worker.jobs j
        join graphile_worker._private_jobs p on p.id = j.id
       where j.key like ${`%:${agent.id}`} order by j.key`.execute(trx),
  );
  return result.rows;
}

export async function settle(agent: Pick<Agent, 'id'>): Promise<void> {
  for (const job of await endedJobs(agent)) await settleEndedConnection(db, job.payload);
}

export function endedNotices(standings: readonly Standing[]) {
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

export function disconnect(agent: Agent) {
  return call('POST', `agent-auth/connected/${agent.publicId}/revoke`, ownerAuth);
}

export function allowAgain(agent: Agent): Promise<Agent> {
  return connect(SCOPES, agent.clientId);
}

export async function reuseRefreshToken(agent: Agent): Promise<void> {
  const fields = {
    grant_type: 'refresh_token',
    client_id: agent.clientId,
    refresh_token: agent.refreshToken,
  };
  const use = () =>
    app.request(`${BASE}/v1/agent-auth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    });
  expect((await use()).status).toBe(200);
  expect((await use()).status).toBe(400);
}

export function voidedBy(destinationId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['actor_kind', 'actor_id', 'surface', 'decision', 'policy_version'])
      .where('resource_id', '=', destinationId)
      .where('action', '=', 'destination.approval_voided')
      .execute(),
  );
}

export function giveUpToken(agent: Agent) {
  return app.request(`${BASE}/v1/agent-auth/revoke`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: agent.clientId, token: agent.refreshToken }).toString(),
  });
}
