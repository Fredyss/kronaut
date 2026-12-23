import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { callTool } from '../../../actors/mcp/testing.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import {
  accountA,
  call,
  create,
  draft,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function coveredKey() {
  const auth = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  const granted = await call('POST', 'standing-approvals', ownerAuth, {
    grantId: encodePublicId('grant', row.id),
    channelIds: [accountA],
    windowEnd: Temporal.Now.instant()
      .add({ hours: 7 * 24 })
      .toString(),
  });
  expect(granted.status).toBe(201);
  return { auth, id: row.id };
}

function scheduledAudit(postId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['actor_kind', 'actor_id', 'grant_kind', 'sponsor_user_id', 'surface', 'tool'])
      .where('action', '=', 'destination.scheduled')
      .where('post_id', '=', internal(postId))
      .executeTakeFirstOrThrow(),
  );
}

describe('the audit row of a schedule under a standing approval', () => {
  it('names the MCP surface and tool when the key schedules through MCP', async () => {
    const key = await coveredKey();
    const post = await create(key.auth, draft());
    const result = await callTool(key.auth, 'schedule_approved_post', {
      postId: post.id,
      body: {
        expectedVersion: post.version,
        mode: 'instant',
        scheduleLocal: inMinutes(120),
        scheduleTz: TZ,
      },
      idempotencyKey: randomUUID(),
    });
    expect(result.isError).toBeUndefined();
    expect(await scheduledAudit(post.id)).toEqual({
      actor_kind: 'grant',
      actor_id: key.id,
      grant_kind: 'api_key',
      sponsor_user_id: ownerId,
      surface: 'mcp',
      tool: 'schedule_approved_post',
    });
  });

  it('names the API surface and no tool when the key schedules over HTTP', async () => {
    const key = await coveredKey();
    const post = await create(key.auth, draft());
    const body = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
    expect((await scheduleCall(post, body, key.auth)).status).toBe(200);
    expect(await scheduledAudit(post.id)).toEqual({
      actor_kind: 'grant',
      actor_id: key.id,
      grant_kind: 'api_key',
      sponsor_user_id: ownerId,
      surface: 'api',
      tool: null,
    });
  });
});
