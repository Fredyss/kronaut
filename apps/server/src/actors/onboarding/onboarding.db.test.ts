import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { grantKeyId, provisionTestWorkspace, requestAs } from '../../base/http/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  app,
  BASE,
  CLI,
  call,
  create,
  db,
  draft,
  fake,
  grantAuth,
  inMinutes,
  insertAccount,
  insertGrant,
  internal,
  keyring,
  media,
  owner,
  ownerAuth,
  ownerId,
  providers,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { connectAgent } from '../../identity/auth/oauth/testing.ts';
import {
  addMember,
  decided,
  destinationsOf,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../steps/approvals/testing.ts';
import { publishDeps, runPublish } from '../../steps/publish/task.ts';

const NONE = {
  channel: false,
  apiKey: false,
  agentDraft: false,
  agentApproved: false,
  agentPublished: false,
};

let test: TestDatabase;
let approver: Member;
let agent: Auth;
let fresh: string;
let assistant: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'required', allow_self_approval: false });
  approver = await addMember('onboarding-approver', true);
  agent = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
  });
  fresh = await provisionTestWorkspace(db, ownerId, 'ws-onboarding-fresh');
  assistant = await insertAssistant();
});

beforeEach(async () => {
  await setKeys({ revoked_at: null, expires_at: null });
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('posts')
      .set({ created_by_grant_id: assistant })
      .where('workspace_id', '=', workspaceId)
      .where('created_by_grant_id', 'is not', null)
      .execute(),
  );
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function urlOf(ws: string): string {
  return `${BASE}/v1/workspaces/${encodePublicId('workspace', ws)}/onboarding`;
}

async function progressOf(ws: string = workspaceId): Promise<unknown> {
  const response = await requestAs(app, ownerAuth, { method: 'GET', url: urlOf(ws) });
  expect(response.status).toBe(200);
  return await response.json();
}

async function approved(post: PostDto, auth: Auth): Promise<PostDto> {
  const sent = await requested(post, {}, auth);
  await decided(await openRequestOf(sent), 'approve', approver.auth);
  const response = await call('GET', `posts/${sent.id}`, auth);
  return (await response.json()) as PostDto;
}

async function published(post: PostDto, auth: Auth, remoteId: string): Promise<void> {
  const [before] = await destinationsOf(post);
  if (before?.state === 'draft') {
    const response = await scheduleCall(
      post,
      { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ },
      auth,
    );
    expect(response.status).toBe(200);
  }
  const [destination] = await destinationsOf(post);
  const id = destination?.id ?? '';
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set run_at = now() - interval '1 second' where id = ${id}`.execute(
      trx,
    ),
  );
  fake.script({ kind: 'publish', remoteId, url: `https://fake.example.test/${remoteId}` });
  const deps = publishDeps({
    db,
    providers,
    keyring,
    media,
    logger: pino({ level: 'silent' }),
    workerId: 'onboarding-test',
    publicBaseUrl: BASE,
  });
  await runPublish(deps, { workspaceId, id });
  expect((await destinationsOf(post))[0]?.state).toBe('published');
}

async function insertAssistant(): Promise<string> {
  return await owner.withActor(CLI, async (trx) => {
    const grant = await trx
      .insertInto('access_grants')
      .values({
        workspace_id: workspaceId,
        kind: 'internal_ai',
        name: 'Assistant',
        sponsor_user_id: ownerId,
        scopes: ['posts:draft'],
        resource_scope: 'workspace',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return grant.id;
  });
}

async function internalAiPost(): Promise<void> {
  const post = await create(ownerAuth, draft());
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('posts')
      .set({ created_by_grant_id: assistant })
      .where('id', '=', internal(post.id))
      .execute(),
  );
}

async function agentGrantId(): Promise<string> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('grant_tokens')
      .select('grant_id')
      .where('workspace_id', '=', workspaceId)
      .where('key_id', '=', grantKeyId('bearer' in agent ? agent.bearer : ''))
      .executeTakeFirstOrThrow(),
  );
  return encodePublicId('grant', row.grant_id);
}

function setKeys(change: { revoked_at?: Date | null; expires_at?: Date | null }) {
  return owner.withActor(CLI, (trx) =>
    trx
      .updateTable('access_grants')
      .set(change)
      .where('workspace_id', '=', workspaceId)
      .where('kind', '=', 'api_key')
      .execute(),
  );
}

describe('GET /onboarding', () => {
  it('answers all false for a fresh workspace, and follows its channel', async () => {
    expect(await progressOf(fresh)).toEqual(NONE);
    const channel = await insertAccount('Onboarding fresh', fresh);
    expect(await progressOf(fresh)).toEqual({ ...NONE, channel: true });
    const id = decodePublicId('socialAccount', channel) ?? '';
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('social_accounts')
        .set({ status: 'disconnected' })
        .where('id', '=', id)
        .execute(),
    );
    expect(await progressOf(fresh)).toEqual(NONE);
  });

  it("TEN-01: counts only the caller's workspace", async () => {
    expect(await progressOf()).toEqual({ ...NONE, channel: true, apiKey: true });
  });

  it('refuses an editor, an API key and a request without a session', async () => {
    const editor = await addMember('onboarding-editor', false);
    const url = urlOf(workspaceId);
    expect((await requestAs(app, editor.auth, { method: 'GET', url })).status).toBe(403);
    expect((await requestAs(app, grantAuth, { method: 'GET', url })).status).toBe(401);
    expect((await app.request(url)).status).toBe(401);
  });

  it("ignores a person's approved, published post and an internal_ai post", async () => {
    const post = await create(ownerAuth, draft());
    await published(await approved(post, ownerAuth), ownerAuth, 'r-onboarding-person');
    await internalAiPost();
    expect(await progressOf()).toEqual({ ...NONE, channel: true, apiKey: true });
  });

  it("keeps an agent's post scheduled under a standing approval as approved, even after it goes back to a draft", async () => {
    const post = await create(agent, draft());
    expect(await progressOf()).toMatchObject({ agentDraft: true, agentApproved: false });
    const grant = await call('POST', 'standing-approvals', approver.auth, {
      grantId: await agentGrantId(),
      channelIds: [accountA],
      windowEnd: Temporal.Now.instant()
        .add({ hours: 24 * 7 })
        .toString(),
    });
    expect(grant.status).toBe(201);
    const scheduled = await scheduleCall(
      post,
      { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ },
      agent,
    );
    expect(scheduled.status).toBe(200);
    expect(await progressOf()).toMatchObject({ agentApproved: true });
    const moved = await call('POST', `posts/${post.id}/reschedule`, agent, {
      expectedVersion: ((await scheduled.json()) as PostDto).version,
      scheduleLocal: inMinutes(180),
      scheduleTz: TZ,
    });
    expect(moved.status).toBe(200);
    await owner.withActor(CLI, (trx) =>
      trx
        .deleteFrom('audit_events')
        .where('post_id', '=', internal(post.id))
        .where('action', '=', 'destination.scheduled')
        .execute(),
    );
    expect(await progressOf()).toMatchObject({ agentApproved: true });
    const canceled = await call('POST', `posts/${post.id}/cancel`, ownerAuth, {
      expectedVersion: ((await moved.json()) as PostDto).version,
    });
    expect(canceled.status).toBe(200);
    const edited = await call('PATCH', `posts/${post.id}`, agent, {
      expectedVersion: ((await canceled.json()) as PostDto).version,
      ...draft(),
    });
    expect(edited.status).toBe(200);
    expect(await progressOf()).toMatchObject({ agentApproved: true });
    await owner.withActor(CLI, (trx) =>
      trx.deleteFrom('audit_events').where('post_id', '=', internal(post.id)).execute(),
    );
    expect(await progressOf()).toMatchObject({ agentApproved: false });
  });

  it("follows an agent's draft, even deleted, then its approval and publish", async () => {
    const first = await create(agent, draft());
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('posts')
        .set({ deleted_at: new Date() })
        .where('id', '=', internal(first.id))
        .execute(),
    );
    expect(await progressOf()).toMatchObject({ agentDraft: true, agentApproved: false });
    const post = await approved(await create(agent, draft()), agent);
    expect(await progressOf()).toMatchObject({ agentApproved: true, agentPublished: false });
    await published(post, agent, 'r-onboarding-agent');
    expect(await progressOf()).toMatchObject({ agentPublished: true });
    const revoked = await owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
      trx
        .updateTable('approval_requests')
        .set({ state: 'revoked' })
        .where('post_id', '=', internal(post.id))
        .where('state', '=', 'approved')
        .executeTakeFirstOrThrow(),
    );
    expect(revoked.numUpdatedRows).toBe(1n);
    expect(await progressOf()).toMatchObject({ agentApproved: true });
    expect(await progressOf(fresh)).toEqual(NONE);
  });

  it('turns apiKey off when every key is expired or revoked', async () => {
    await create(agent, draft());
    await setKeys({ expires_at: new Date(Date.now() - 60_000) });
    expect(await progressOf()).toMatchObject({ apiKey: false, agentDraft: true });
    await setKeys({ expires_at: null });
    expect(await progressOf()).toMatchObject({ apiKey: true });
    await setKeys({ revoked_at: new Date() });
    expect(await progressOf()).toMatchObject({ apiKey: false });
  });

  it('counts a live OAuth grant as the key step, and posts it created as agent posts', async () => {
    await published(
      await approved(await create(agent, draft()), agent),
      agent,
      'r-onboarding-oauth',
    );
    await setKeys({ revoked_at: new Date() });
    expect(await progressOf()).toMatchObject({ apiKey: false });
    const cookie = 'cookie' in ownerAuth ? ownerAuth.cookie : '';
    const connection = await connectAgent(app, cookie, workspaceId);
    expect(await progressOf()).toMatchObject({ apiKey: true });
    await owner.withActor(CLI, async (trx) => {
      const grant = await trx
        .selectFrom('access_grants as g')
        .innerJoin('oauth_clients as c', 'c.id', 'g.oauth_client_id')
        .select('g.id')
        .where('c.client_id', '=', connection.clientId)
        .executeTakeFirstOrThrow();
      const keys = trx
        .selectFrom('access_grants')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .where('kind', '=', 'api_key');
      await trx
        .updateTable('posts')
        .set({ created_by_grant_id: grant.id })
        .where('workspace_id', '=', workspaceId)
        .where('created_by_grant_id', 'in', keys)
        .execute();
    });
    expect(await progressOf()).toMatchObject({
      apiKey: true,
      agentDraft: true,
      agentApproved: true,
      agentPublished: true,
    });
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('grant_tokens')
        .set({ expires_at: new Date(Date.now() - 60_000) })
        .where('workspace_id', '=', workspaceId)
        .where('kind', '=', 'refresh')
        .execute(),
    );
    expect(await progressOf()).toMatchObject({ apiKey: false, agentPublished: true });
  });
});
