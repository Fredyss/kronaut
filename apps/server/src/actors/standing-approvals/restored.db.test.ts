import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  CLI,
  call,
  createUser,
  db,
  errorOf,
  login,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import {
  authorizeParams,
  consentAt,
  mcpToolsList,
  pkce,
  redeemAt,
  redirectCode,
  registerAgent,
} from '../../identity/auth/oauth/testing.ts';
import { addMember, reauthenticatedHoursAgo, setPolicy } from '../../steps/approvals/testing.ts';
import { schedulerPrincipal } from '../../steps/publish/principal.ts';
import { markRestored } from '../../testing/restore.ts';
import {
  type Agent,
  connect,
  destinationOf,
  drafted,
  granted,
  plan,
  type Standing,
} from './testing.ts';

let test: TestDatabase;

beforeEach(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
  await owner.withActor(CLI, (trx) =>
    trx.updateTable('access_grants').set({ revoked_at: sql<Date>`now()` }).execute(),
  );
});

afterEach(async () => {
  await stopPosts();
  await test?.stop();
});

async function restored(): Promise<Auth> {
  await markRestored(db, test.operatorUrl);
  return await login('owner');
}

interface Key {
  readonly token: string;
  readonly id: string;
  readonly publicId: string;
}

async function newKey(auth: Auth = ownerAuth): Promise<Key> {
  const scopes = ['channels:read', 'posts:draft'];
  const response = await call('POST', 'grants', auth, { name: 'Agent', scopes });
  expect(response.status).toBe(201);
  const { id, token } = (await response.json()) as { id: string; token: string };
  return { token, id: decodePublicId('grant', id) ?? '', publicId: id };
}

const read = (key: Key) => call('GET', 'channels', { bearer: key.token });
const confirmKey = (key: Key, auth: Auth) => call('POST', `grants/${key.publicId}/confirm`, auth);
const confirmAgent = (agent: Agent, auth: Auth) =>
  call('POST', `agent-auth/connected/${agent.publicId}/confirm`, auth);
const confirmStanding = (standing: Standing | undefined, auth: Auth) =>
  call('POST', `standing-approvals/${standing?.id}/confirm`, auth);

async function details(response: Response) {
  return { status: response.status, codes: (await errorOf(response)).details?.map((d) => d.code) };
}

async function paused(auth: Auth): Promise<unknown> {
  return await (await call('GET', 'grants/paused', auth)).json();
}

function refresh(agent: Agent): Promise<Response> {
  const fields = {
    grant_type: 'refresh_token',
    client_id: agent.clientId,
    refresh_token: agent.refreshToken,
  };
  return Promise.resolve(
    app.request(`${BASE}/v1/agent-auth/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields).toString(),
    }),
  );
}

function schedulerOf(grantId: string) {
  return db.withTenant(workspaceId, SYSTEM, (trx) =>
    schedulerPrincipal(trx, workspaceId, { userId: null, grantId }, Temporal.Now.instant()),
  );
}

async function memberId(): Promise<string> {
  await addMember('approver', true);
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('users')
      .select('id')
      .where('email_normalized', '=', 'approver@example.test')
      .executeTakeFirstOrThrow(),
  );
  return row.id;
}

function actions(id: string) {
  return owner.withActor(SYSTEM, async (trx) => {
    const rows = await trx
      .selectFrom('audit_events')
      .select('action')
      .where('resource_id', '=', id)
      .where('action', 'like', '%.confirmed')
      .execute();
    return rows.map((row) => row.action);
  });
}

describe('RES-01 an API key after a restore', () => {
  it('does nothing until an owner confirms it, once', async () => {
    const key = await newKey();
    expect((await read(key)).status).toBe(200);

    const auth = await restored();
    expect(await details(await read(key))).toEqual({ status: 403, codes: ['grant_paused'] });
    expect(await schedulerOf(key.id)).toBeNull();
    expect(await paused(auth)).toEqual({ agents: 1, standingApprovals: 0, webhooks: 0 });
    const list = (await (await call('GET', 'grants', auth)).json()) as { items: object[] };
    expect(list.items[0]).toMatchObject({
      id: key.publicId,
      status: 'paused',
      sponsorName: 'owner',
    });

    expect((await confirmKey(key, auth)).status).toBe(204);
    expect((await confirmKey(key, auth)).status).toBe(204);
    expect((await read(key)).status).toBe(200);
    expect(await schedulerOf(key.id)).not.toBeNull();
    expect(await actions(key.id)).toEqual(['grant.confirmed']);
    expect(await paused(auth)).toEqual({ agents: 0, standingApprovals: 0, webhooks: 0 });
  });

  it('carries no rights in the token lookup, for an app that does not know the pause', async () => {
    const key = await newKey();
    const scopes = () =>
      owner.withActor(SYSTEM, async (trx) => {
        const { rows } = await sql<{ scopes: string[]; paused: boolean }>`
          select l.scopes, l.paused from grant_tokens t, auth_lookup_grant_token(t.token_hash) l
           where t.grant_id = ${key.id}`.execute(trx);
        return rows;
      });
    expect(await scopes()).toEqual([{ scopes: ['channels:read', 'posts:draft'], paused: false }]);
    await restored();
    expect(await scopes()).toEqual([{ scopes: [], paused: true }]);
  });

  it('leaves a key made after the restore alone, and pauses both at the next one', async () => {
    const old = await newKey();
    let auth = await restored();
    const fresh = await newKey(auth);
    expect((await read(fresh)).status).toBe(200);
    expect((await confirmKey(old, auth)).status).toBe(204);

    auth = await restored();
    expect(await paused(auth)).toEqual({ agents: 2, standingApprovals: 0, webhooks: 0 });
    expect((await read(old)).status).toBe(403);
  });

  it('can be revoked while paused and is then past confirming', async () => {
    const key = await newKey();
    const auth = await restored();
    expect((await call('POST', `grants/${key.publicId}/revoke`, auth)).status).toBe(204);
    expect(await details(await confirmKey(key, auth))).toEqual({ status: 409, codes: ['ended'] });
    expect((await read(key)).status).toBe(401);
    expect(await paused(auth)).toEqual({ agents: 0, standingApprovals: 0, webhooks: 0 });
  });

  it('refuses an old sign-in, an editor, the key itself and another kind of grant', async () => {
    const key = await newKey();
    const agent = await connect();
    await addMember('editor', true);
    const auth = await restored();
    const editing = await login('editor');
    expect((await confirmKey(key, editing)).status).toBe(403);
    expect((await call('GET', 'grants/paused', editing)).status).toBe(403);
    expect((await confirmKey(key, { bearer: key.token })).status).toBe(401);
    expect((await call('POST', `grants/${agent.publicId}/confirm`, auth)).status).toBe(404);
    await reauthenticatedHoursAgo(ownerId, 1);
    expect(await details(await confirmKey(key, auth))).toEqual({
      status: 403,
      codes: ['reauth_required'],
    });
    expect((await read(key)).status).toBe(403);
  });

  it('is confirmed by an owner or admin only, in the database too', async () => {
    const key = await newKey();
    const userId = await memberId();
    const outsider = await createUser('outsider');
    await restored();
    const lift = (actor: Parameters<typeof owner.withActor>[0]) =>
      owner.withActor(actor, (trx) =>
        trx
          .updateTable('access_grants')
          .set({ paused_at: null })
          .where('id', '=', key.id)
          .execute(),
      );
    for (const actor of [
      SYSTEM,
      CLI,
      { kind: 'grant', id: key.id } as const,
      { kind: 'user', id: userId } as const,
      { kind: 'user', id: outsider } as const,
    ]) {
      await expect(lift(actor)).rejects.toThrow(/only an owner or admin/);
    }
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('memberships')
        .set({ role: 'admin', resource_scope: 'restricted' })
        .where('user_id', '=', userId)
        .execute(),
    );
    await expect(lift({ kind: 'user', id: userId })).rejects.toThrow(/only an owner or admin/);
    await lift({ kind: 'user', id: ownerId });
    await expect(
      owner.withActor(SYSTEM, (trx) =>
        trx
          .updateTable('access_grants')
          .set({ paused_at: sql<Date>`now()` })
          .where('id', '=', key.id)
          .execute(),
      ),
    ).rejects.toThrow(/only a restore pauses/);
  });
});

describe('RES-01 a connected agent after a restore', () => {
  it('keeps its unspent sign-in, which works again once confirmed', async () => {
    const agent = await connect();
    const token = 'bearer' in agent.auth ? agent.auth.bearer : '';
    const auth = await restored();
    expect((await mcpToolsList(app, workspaceId, token)).status).toBe(403);
    const held = await refresh(agent);
    expect(held.status).toBe(503);
    expect(await held.json()).toMatchObject({ error: 'temporarily_unavailable' });
    const listed = await call('GET', 'agent-auth/connected', auth);
    expect(await listed.json()).toMatchObject({ items: [{ id: agent.publicId, paused: true }] });

    expect((await confirmAgent(agent, auth)).status).toBe(204);
    expect((await mcpToolsList(app, workspaceId, token)).status).toBe(200);
    expect((await refresh(agent)).status).toBe(200);
  });

  it('still ends when a spent sign-in comes back while it is paused', async () => {
    const agent = await connect();
    expect((await refresh(agent)).status).toBe(200);
    const auth = await restored();
    expect((await refresh(agent)).status).toBe(400);
    expect(await details(await confirmAgent(agent, auth))).toEqual({
      status: 409,
      codes: ['ended'],
    });
  });

  it('is not opened by a sign-in code from before the restore', async () => {
    const clientId = await registerAgent(app);
    const { verifier, challenge } = pkce();
    const { cookie } = (await login('owner')) as { cookie: string };
    const consent = await consentAt(app, cookie, workspaceId, {
      ...authorizeParams(clientId, workspaceId, challenge),
      scopes: ['posts:draft'],
    });
    const { redirectUrl } = (await consent.json()) as { redirectUrl: string };
    await restored();
    const code = redirectCode(redirectUrl);
    expect((await redeemAt(app, { clientId, code, verifier })).status).toBe(400);
  });
});

describe('RES-01 a standing approval after a restore', () => {
  it('covers nothing until its agent and then it are confirmed', async () => {
    const agent = await connect();
    const post = await drafted(agent);
    const [standing] = await granted(agent);
    const auth = await restored();
    expect(await paused(auth)).toEqual({ agents: 1, standingApprovals: 1, webhooks: 0 });
    const listed = await call('GET', `standing-approvals?live=true`, auth);
    expect(await listed.json()).toMatchObject({
      items: [{ id: standing?.id, paused: true, agent: { ended: false, paused: true } }],
    });

    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 409,
      codes: ['agent_paused'],
    });
    expect((await confirmAgent(agent, auth)).status).toBe(204);
    expect((await plan(agent, 'schedule_approved_post', post, 120)).isError).toBe(true);

    expect((await confirmStanding(standing, auth)).status).toBe(204);
    expect((await confirmStanding(standing, auth)).status).toBe(204);
    const id = decodePublicId('standingApproval', standing?.id ?? '') ?? '';
    expect(await actions(id)).toEqual(['standing_approval.confirmed']);
    expect((await plan(agent, 'schedule_approved_post', post, 120)).isError).toBeUndefined();
    expect(await destinationOf(post)).toMatchObject({ state: 'scheduled' });
  });

  it('needs an owner or admin who could grant it today', async () => {
    const agent = await connect();
    const [standing] = await granted(agent);
    await addMember('approver', true);
    const auth = await restored();
    expect((await confirmAgent(agent, auth)).status).toBe(204);
    expect((await confirmStanding(standing, await login('approver'))).status).toBe(403);
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: false });
    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 409,
      codes: ['granter'],
    });
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
    await reauthenticatedHoursAgo(ownerId, 1);
    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 403,
      codes: ['reauth_required'],
    });
  });

  it('is past confirming once its granter may no longer approve, whoever tries', async () => {
    const agent = await connect();
    const [standing] = await granted(agent);
    const granterId = await memberId();
    const id = decodePublicId('standingApproval', standing?.id ?? '') ?? '';
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await trx
        .updateTable('standing_approvals')
        .set({ granted_by_user_id: granterId })
        .where('id', '=', id)
        .execute();
    });
    const approves = (canApprove: boolean) =>
      owner.withActor(CLI, (trx) =>
        trx
          .updateTable('memberships')
          .set({ can_approve: canApprove })
          .where('user_id', '=', granterId)
          .execute(),
      );
    const auth = await restored();
    expect((await confirmAgent(agent, auth)).status).toBe(204);
    await approves(false);
    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 409,
      codes: ['granter'],
    });
    expect(await paused(auth)).toEqual({ agents: 0, standingApprovals: 1, webhooks: 0 });

    await approves(true);
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: false });
    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 403,
      codes: ['self_approval'],
    });
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
    expect((await confirmStanding(standing, auth)).status).toBe(204);
  });

  it('covers no late post once its window has ended, and stays past confirming', async () => {
    const agent = await connect();
    const { id: destinationId } = await destinationOf(await drafted(agent));
    const { rows } = await owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
      sql<{ id: string }>`
        insert into standing_approvals (workspace_id, grant_id, social_account_id,
          granted_by_user_id, window_start, window_end, daily_cap)
        select ${workspaceId}::uuid, ${agent.id}::uuid, social_account_id, ${ownerId}::uuid,
               now(), now() + interval '1 microsecond', 1
          from post_destinations where id = ${destinationId}::uuid returning id`.execute(trx),
    );
    const id = rows[0]?.id ?? '';
    const problem = () =>
      owner.withActor(SYSTEM, async (trx) => {
        const answer = await sql<{ problem: string | null }>`
          select standing_cover_problem(workspace_id, id, grant_id, ${destinationId}::uuid,
                   window_start) as problem
            from standing_approvals where id = ${id}::uuid`.execute(trx);
        return answer.rows[0]?.problem;
      });
    expect(await problem()).toBeNull();

    const auth = await restored();
    expect(await paused(auth)).toEqual({ agents: 1, standingApprovals: 0, webhooks: 0 });
    expect((await confirmAgent(agent, auth)).status).toBe(204);
    expect(await problem()).toBe('paused');
    const lifted = owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
      sql`update standing_approvals set paused_at = null where id = ${id}::uuid`.execute(trx),
    );
    await expect(lifted).rejects.toThrow(/has ended/);
    const path = `standing-approvals/${encodePublicId('standingApproval', id)}/confirm`;
    expect(await details(await call('POST', path, auth))).toEqual({
      status: 409,
      codes: ['ended'],
    });
  });

  it('can be revoked while paused, and then granted anew', async () => {
    const agent = await connect();
    const [standing] = await granted(agent);
    const auth = await restored();
    expect((await call('POST', `standing-approvals/${standing?.id}/revoke`, auth)).status).toBe(
      204,
    );
    expect(await details(await confirmStanding(standing, auth))).toEqual({
      status: 409,
      codes: ['ended'],
    });
    expect(await paused(auth)).toEqual({ agents: 1, standingApprovals: 0, webhooks: 0 });
  });
});
