import { randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  accountB,
  app,
  BASE,
  brokerDb,
  CLI,
  call,
  create,
  draft,
  errorOf,
  inMinutes,
  insertGrant,
  internal,
  keyring,
  owner,
  ownerAuth,
  ownerId,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { saveCredential } from '../../infrastructure/credentials/credential-store.ts';
import { addMember, decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import {
  callTool,
  codeOf,
  foreignPost as foreignPostOf,
  headersFor,
  listTools,
  mcpUrl,
  rpc,
} from './testing.ts';

const ALL_SCOPES = [
  'brands:read',
  'channels:read',
  'groups:read',
  'posts:read',
  'posts:draft',
  'posts:submit',
  'posts:schedule',
  'posts:cancel',
  'media:read',
  'media:write',
  'analytics:read',
];

let test: TestDatabase;
let agent: Auth;
let otherWorkspace: string;
let foreignPost: PostDto;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  agent = await insertGrant({ scopes: ALL_SCOPES });
  const foreign = await foreignPostOf();
  otherWorkspace = foreign.workspaceId;
  foreignPost = foreign.post;
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

describe('mcp endpoint', () => {
  it('initializes without a session and accepts only an API key', async () => {
    const init = {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    };
    const response = await rpc(agent, 'initialize', init);
    expect(response.status).toBe(200);
    expect(response.headers.get('mcp-session-id')).toBeNull();
    const cookie = await rpc(ownerAuth, 'initialize', init);
    expect(cookie.status).toBe(401);
    const metadata = `${BASE}/.well-known/oauth-protected-resource${new URL(mcpUrl()).pathname}`;
    expect(cookie.headers.get('www-authenticate')).toBe(
      `Bearer realm="kronaut", resource_metadata="${metadata}"`,
    );
    const get = await app.request(mcpUrl(), { method: 'GET', headers: headersFor(agent) });
    expect(get.status).toBe(405);
  });

  it('takes one message per request', async () => {
    const message = { jsonrpc: '2.0', id: 1, method: 'tools/list' };
    const batch = await app.request(mcpUrl(), {
      method: 'POST',
      headers: headersFor(agent),
      body: JSON.stringify([message, { ...message, id: 2 }]),
    });
    expect(batch.status).toBe(400);
  });

  it('refuses a foreign Host or Origin and another workspace in the path', async () => {
    const foreign = await rpc(agent, 'tools/list', {}, { origin: 'https://evil.example.test' });
    expect(foreign.status).toBe(403);
    const rebound = await rpc(agent, 'tools/list', {}, { host: 'evil.example.test' });
    expect(rebound.status).toBe(403);
    const other = await app.request(mcpUrl(otherWorkspace), {
      method: 'POST',
      headers: headersFor(agent),
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    });
    expect(other.status).toBe(404);
  });

  it("lists only the tools the key's scopes allow, and refuses the others", async () => {
    expect(await listTools(agent)).toHaveLength(21);
    const reader = await insertGrant({ scopes: ['posts:read'] });
    expect((await listTools(reader)).sort()).toEqual([
      'get_publish_status',
      'list_posts',
      'preview_post',
      'validate_draft',
    ]);
    const hidden = await rpc(reader, 'tools/call', {
      name: 'draft_campaign',
      arguments: { body: draft(), idempotencyKey: randomUUID() },
    });
    expect(((await hidden.json()) as { error?: { code: number } }).error?.code).toBe(-32602);
  });

  it("lists only what the sponsor's current role allows", async () => {
    const sponsor = await addMember('mcp-sponsor', false);
    const sponsored = await insertGrant({ scopes: ALL_SCOPES, sponsorUserId: sponsor.id });
    expect(await listTools(sponsored)).toHaveLength(21);
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('memberships')
        .set({ role: 'contributor' })
        .where('workspace_id', '=', workspaceId)
        .where('user_id', '=', sponsor.id)
        .execute(),
    );
    const listed = await listTools(sponsored);
    expect(listed).toHaveLength(17);
    expect(listed).not.toContain('schedule_approved_post');
    expect(listed).not.toContain('cancel_scheduled_post');
  });
});

describe('mcp tools', () => {
  it("TEN-01: another workspace's post is not found", async () => {
    const result = await callTool(agent, 'get_publish_status', { postId: foreignPost.id });
    expect(result.isError).toBe(true);
    expect(codeOf(result)).toBe('not_found');
  });

  it("keeps a restricted key's resource access, with the same code as REST", async () => {
    const restricted = await insertGrant({ scopes: ['posts:read'], accounts: [accountA] });
    const post = await create(ownerAuth, draft(accountB));
    const result = await callTool(restricted, 'get_publish_status', { postId: post.id });
    expect(result.isError).toBe(true);
    const rest = await call('GET', `posts/${post.id}`, restricted);
    expect(codeOf(result)).toBe((await errorOf(rest)).code);
  });

  it('replays a starred tool with the same key and keeps the key for 7 days', async () => {
    const idempotencyKey = randomUUID();
    const first = await callTool(agent, 'draft_campaign', { body: draft(), idempotencyKey });
    const again = await callTool(agent, 'draft_campaign', { body: draft(), idempotencyKey });
    expect(first.isError).toBeUndefined();
    expect(again.structuredContent.id).toBe(first.structuredContent.id);
    const row = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('idempotency_keys')
        .select(['created_at', 'expires_at'])
        .where('key', '=', idempotencyKey)
        .executeTakeFirstOrThrow(),
    );
    const days = (row.expires_at.getTime() - row.created_at.getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(7);
    const missing = await callTool(agent, 'draft_campaign', { body: draft() });
    expect(codeOf(missing)).toBe('idempotency_key_required');
  });

  it('refuses to schedule a post that is not approved (APR-03)', async () => {
    const drafted = await callTool(agent, 'draft_campaign', {
      body: draft(),
      idempotencyKey: randomUUID(),
    });
    const result = await callTool(agent, 'schedule_approved_post', {
      postId: drafted.structuredContent.id,
      body: {
        expectedVersion: drafted.structuredContent.version,
        mode: 'instant',
        scheduleLocal: inMinutes(120),
        scheduleTz: TZ,
      },
      idempotencyKey: randomUUID(),
    });
    expect(result.isError).toBe(true);
    expect(codeOf(result)).toBe('approval_required');
  });

  it('schedules an approved post, and audits a cancel with the tool name', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: false });
    const approver = await addMember('mcp-approver', true);
    const drafted = await callTool(agent, 'draft_campaign', {
      body: draft(),
      idempotencyKey: randomUUID(),
    });
    const postId = drafted.structuredContent.id as string;
    const requested = await callTool(agent, 'request_approval', {
      postId,
      body: { expectedVersion: drafted.structuredContent.version },
      idempotencyKey: randomUUID(),
    });
    expect(requested.isError).toBeUndefined();
    expect(drafted.structuredContent.approval).toBeNull();
    const request = await openRequestOf({ id: postId } as PostDto);
    expect(requested.structuredContent.approval).toEqual({
      requestId: request.id,
      state: 'open',
      postVersion: requested.structuredContent.version,
    });
    await decided(request, 'approve', approver.auth);
    const status = await callTool(agent, 'get_publish_status', { postId });
    expect(status.structuredContent.approval).toEqual({
      requestId: request.id,
      state: 'approved',
      postVersion: status.structuredContent.version,
    });
    const scheduled = await callTool(agent, 'schedule_approved_post', {
      postId,
      body: { expectedVersion: status.structuredContent.version, mode: 'asap' },
      idempotencyKey: randomUUID(),
    });
    expect(scheduled.isError).toBeUndefined();
    const [destination] = scheduled.structuredContent.destinations as { state: string }[];
    expect(destination?.state).toBe('scheduled');

    const canceled = await callTool(agent, 'cancel_scheduled_post', {
      postId,
      body: { expectedVersion: scheduled.structuredContent.version },
    });
    expect(canceled.isError).toBeUndefined();
    const audit = await owner.withActor(CLI, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['actor_kind', 'surface', 'tool'])
        .where('post_id', '=', internal(postId))
        .where('action', '=', 'destination.canceled')
        .execute(),
    );
    expect(audit).toEqual([{ actor_kind: 'grant', surface: 'mcp', tool: 'cancel_scheduled_post' }]);
  });

  it('builds the brand context from the parts the key may read', async () => {
    const full = await callTool(agent, 'get_brand_context', {});
    expect(full.isError).toBeUndefined();
    expect(full.structuredContent.omitted).toEqual([]);
    const fullBrands = full.structuredContent.brands as { archived: unknown }[];
    expect(fullBrands.every((brand) => typeof brand.archived === 'boolean')).toBe(true);
    const unbranded = full.structuredContent.unbranded as { channels: { id: string }[] };
    expect(unbranded.channels.length).toBeGreaterThan(0);
    const brandsOnly = await insertGrant({ scopes: ['posts:read', 'brands:read'] });
    const partial = await callTool(brandsOnly, 'get_brand_context', {});
    expect(partial.isError).toBeUndefined();
    expect(partial.structuredContent.omitted).toEqual(['channels']);
  });

  it('INJ-02: wraps third-party text as untrusted', async () => {
    const doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cheers' }] }],
    };
    const text = await call('POST', 'saved-texts', ownerAuth, { name: 'Sig', doc });
    const saved = (await text.json()) as { id: string };
    const sign = (savedTextId: string | null) =>
      call('PUT', `channels/${accountA}/saved-text`, ownerAuth, { savedTextId });
    await sign(saved.id);
    const channels = await callTool(agent, 'list_channels', {});
    const [first] = channels.structuredContent.items as {
      displayName: unknown;
      signature: unknown;
    }[];
    expect(first?.displayName).toEqual({ untrusted: true, source: 'provider', text: 'Account A' });
    expect(first?.signature).toEqual({
      id: saved.id,
      name: { untrusted: true, source: 'post', text: 'Sig' },
      text: { untrusted: true, source: 'post', text: 'Cheers' },
    });
    await sign(null);
    const post = await create(ownerAuth, draft());
    const preview = await callTool(agent, 'preview_post', { postId: post.id });
    const [destination] = preview.structuredContent.destinations as {
      items: { text: unknown }[];
    }[];
    expect(destination?.items[0]?.text).toEqual({ untrusted: true, source: 'post', text: 'Ahoj' });
    const status = await callTool(agent, 'validate_draft', { postId: post.id });
    expect(status.structuredContent.valid).toBe(true);
  });

  it('SEC-01: no credential or key reaches MCP output', async () => {
    const canary = `CANARY_${randomBytes(12).toString('hex')}`;
    await brokerDb.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
      saveCredential(trx, keyring, {
        workspaceId,
        socialAccountId: decodePublicId('socialAccount', accountA) ?? '',
        kind: 'oauth',
        value: { token: canary },
        grantedScopes: [],
      }),
    );
    const post = await create(ownerAuth, draft());
    const outputs: string[] = [JSON.stringify(await listTools(agent))];
    for (const [name, args] of [
      ['get_brand_context', {}],
      ['list_channels', {}],
      ['list_account_groups', {}],
      ['get_publish_status', { postId: post.id }],
      ['preview_post', { postId: post.id }],
      ['validate_draft', { postId: post.id }],
      ['get_post_metrics', { postId: post.id }],
      ['list_posts', { query: { unscheduled: 'true' } }],
      ['list_media', {}],
      ['get_channel_queue', { channelId: accountA }],
      [
        'get_channel_metrics',
        { channelId: accountA, query: { from: '2026-11-10', to: '2026-11-20' } },
      ],
      ['get_analytics_summary', {}],
      ['get_publish_status', { postId: 'post_missing' }],
    ] as const) {
      const result = await callTool(agent, name, args);
      if (!('postId' in args && args.postId === 'post_missing')) {
        expect(result.isError, name).toBeUndefined();
      }
      outputs.push(JSON.stringify(result));
    }
    const secret = 'bearer' in agent ? agent.bearer : '';
    for (const output of outputs) {
      expect(output).not.toContain(canary);
      expect(output).not.toContain(secret);
    }
  });
});
