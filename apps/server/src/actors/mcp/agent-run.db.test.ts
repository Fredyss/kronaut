import { randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  BASE,
  call,
  db,
  doc,
  fake,
  inMinutes,
  insertGrant,
  keyring,
  media,
  owner,
  ownerAuth,
  providers,
  SYSTEM,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { addMember, decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { publishDeps, runPublish } from '../../steps/publish/task.ts';
import { callTool, codeOf } from './testing.ts';

interface Destination {
  readonly id: string;
  readonly state: string;
  readonly remoteUrl: string | null;
}

interface Status {
  readonly id: string;
  readonly version: number;
  readonly destinations: readonly Destination[];
}

const SCOPES = [
  'brands:read',
  'channels:read',
  'media:read',
  'posts:read',
  'posts:draft',
  'posts:submit',
  'posts:schedule',
  'analytics:read',
];

let test: TestDatabase;
let agent: Auth;
let grantPublicId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  agent = await insertGrant({ scopes: SCOPES });
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .where('workspace_id', '=', workspaceId)
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  grantPublicId = encodePublicId('grant', row.id);
  const put = await call('PUT', `channels/${accountA}/queue`, ownerAuth, {
    timezone: TZ,
    slots: [
      { weekday: 1, time: '09:00' },
      { weekday: 4, time: '15:00' },
    ],
  });
  expect(put.status).toBe(200);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function tool(name: string, args: object): Promise<Record<string, unknown>> {
  const result = await callTool(agent, name, args);
  expect(result.isError).toBeUndefined();
  return result.structuredContent;
}

async function status(name: string, args: object): Promise<Status> {
  return (await tool(name, args)) as unknown as Status;
}

async function planAndDraft(): Promise<Status> {
  await tool('get_brand_context', {});
  const channels = (await tool('list_channels', {})).items as { id: string }[];
  expect(channels.map((channel) => channel.id)).toContain(accountA);
  const queue = await tool('get_channel_queue', { channelId: accountA });
  expect(queue.slots).toEqual([
    { weekday: 1, time: '09:00' },
    { weekday: 4, time: '15:00' },
  ]);
  const library = (await tool('list_media', { query: { kind: 'image' } })).items as {
    id: string;
    state: string;
  }[];
  const image = library.find((item) => item.state === 'ready');
  expect(image).toBeDefined();
  const drafted = await status('draft_campaign', {
    body: {
      items: [{ doc: doc('Ahoj'), media: [{ mediaId: image?.id }] }],
      destinations: [{ accountId: accountA, publishType: 'post' }],
    },
    idempotencyKey: randomUUID(),
  });
  const validation = await tool('validate_draft', { postId: drafted.id });
  expect(validation.valid).toBe(true);
  return drafted;
}

async function scheduleFindMove(postId: string): Promise<void> {
  const current = await status('get_publish_status', { postId });
  const scheduled = await status('schedule_approved_post', {
    postId,
    body: {
      expectedVersion: current.version,
      mode: 'instant',
      scheduleLocal: inMinutes(120),
      scheduleTz: TZ,
    },
    idempotencyKey: randomUUID(),
  });
  expect(scheduled.destinations[0]?.state).toBe('scheduled');
  const now = Temporal.Now.instant();
  const listed = await tool('list_posts', {
    query: { from: now.toString(), to: now.add({ hours: 7 * 24 }).toString() },
  });
  expect((listed.items as { id: string }[]).map((item) => item.id)).toContain(postId);
  const moved = await status('reschedule_post', {
    postId,
    body: { expectedVersion: scheduled.version, scheduleLocal: inMinutes(180), scheduleTz: TZ },
    idempotencyKey: randomUUID(),
  });
  expect(moved.destinations[0]?.state).toBe('scheduled');
}

async function publishAndCheck(postId: string, remoteId: string): Promise<void> {
  const before = await status('get_publish_status', { postId });
  const destination = decodePublicId('destination', before.destinations[0]?.id ?? '') ?? '';
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations set run_at = now() - interval '1 second' where id = ${destination}`.execute(
      trx,
    ),
  );
  const url = `https://fake.example.test/${remoteId}`;
  fake.script({ kind: 'publish', remoteId, url });
  const deps = publishDeps({
    db,
    providers,
    keyring,
    media,
    logger: pino({ level: 'silent' }),
    workerId: 'agent-run-test',
    publicBaseUrl: BASE,
  });
  await runPublish(deps, { workspaceId, id: destination });
  const after = await status('get_publish_status', { postId });
  expect(after.destinations[0]).toMatchObject({ state: 'published', remoteUrl: url });
  await tool('get_post_metrics', { postId });
}

describe('an agent run over MCP', () => {
  it('drafts, gets a person to approve, schedules, moves and publishes', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: false });
    const approver = await addMember('agent-run-approver', true);
    const drafted = await planAndDraft();
    await status('request_approval', {
      postId: drafted.id,
      body: { expectedVersion: drafted.version },
      idempotencyKey: randomUUID(),
    });
    const request = await openRequestOf({ id: drafted.id } as PostDto);
    await decided(request, 'approve', approver.auth);
    await scheduleFindMove(drafted.id);
    await publishAndCheck(drafted.id, 'r-agent-approved');
  });

  it('does the same run under a standing approval, without request_approval', async () => {
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
    const drafted = await planAndDraft();
    const refused = await callTool(agent, 'schedule_approved_post', {
      postId: drafted.id,
      body: {
        expectedVersion: drafted.version,
        mode: 'instant',
        scheduleLocal: inMinutes(120),
        scheduleTz: TZ,
      },
      idempotencyKey: randomUUID(),
    });
    expect(codeOf(refused)).toBe('approval_required');
    const granted = await call('POST', 'standing-approvals', ownerAuth, {
      grantId: grantPublicId,
      channelIds: [accountA],
      windowEnd: Temporal.Now.instant()
        .add({ hours: 7 * 24 })
        .toString(),
    });
    expect(granted.status).toBe(201);
    await scheduleFindMove(drafted.id);
    await publishAndCheck(drafted.id, 'r-agent-standing');
  });
});
