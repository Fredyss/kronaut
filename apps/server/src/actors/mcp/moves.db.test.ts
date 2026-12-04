import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { provisionTestWorkspace } from '../../base/http/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  call,
  db,
  draft,
  inMinutes,
  insertAccount,
  insertGrant,
  ownerAuth,
  ownerId,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../steps/approvals/testing.ts';
import { callTool, codeOf, foreignPost } from './testing.ts';

interface Destination {
  readonly state: string;
  readonly scheduledAt: string | null;
}

interface Status {
  readonly id: string;
  readonly version: number;
  readonly scheduleMode: string;
  readonly scheduleLocal: string | null;
  readonly destinations: readonly Destination[];
}

const SCOPES = ['channels:read', 'posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'];

let test: TestDatabase;
let agent: Auth;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  agent = await insertGrant({ scopes: SCOPES });
  await setPolicy({ mode: 'required', allow_self_approval: false });
  approver = await addMember('moves-approver', true);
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

async function tool(name: string, args: object): Promise<Status> {
  const result = await callTool(agent, name, args);
  expect(result.isError).toBeUndefined();
  return result.structuredContent as unknown as Status;
}

async function scheduledPost(): Promise<Status> {
  const drafted = await tool('draft_campaign', { body: draft(), idempotencyKey: randomUUID() });
  const requested = await tool('request_approval', {
    postId: drafted.id,
    body: { expectedVersion: drafted.version },
    idempotencyKey: randomUUID(),
  });
  const request = await openRequestOf({ id: requested.id } as PostDto);
  await decided(request, 'approve', approver.auth);
  const approved = await tool('get_publish_status', { postId: drafted.id });
  const scheduled = await tool('schedule_approved_post', {
    postId: drafted.id,
    body: {
      expectedVersion: approved.version,
      mode: 'instant',
      scheduleLocal: inMinutes(120),
      scheduleTz: TZ,
    },
    idempotencyKey: randomUUID(),
  });
  expect(scheduled.destinations[0]?.state).toBe('scheduled');
  return scheduled;
}

async function restPost(postId: string): Promise<Status> {
  const response = await call('GET', `posts/${postId}`, agent);
  expect(response.status).toBe(200);
  return (await response.json()) as Status;
}

function moveArgs(post: Status, scheduleLocal: string, expectedVersion: number = post.version) {
  return { postId: post.id, body: { expectedVersion, scheduleLocal, scheduleTz: TZ } };
}

describe('get_channel_queue', () => {
  it('answers timezone, slots and upcoming as GET /channels/<id>/queue does', async () => {
    const result = await callTool(agent, 'get_channel_queue', { channelId: accountA });
    expect(result.isError).toBeUndefined();
    const response = await call('GET', `channels/${accountA}/queue`, agent);
    expect(response.status).toBe(200);
    expect(result.structuredContent).toEqual(await response.json());
    expect(result.structuredContent).toMatchObject({
      timezone: TZ,
      slots: [
        { weekday: 1, time: '09:00' },
        { weekday: 4, time: '15:00' },
      ],
    });
    expect((result.structuredContent.upcoming as unknown[]).length).toBeGreaterThan(0);
  });

  it("TEN-01: another workspace's channel is not found", async () => {
    const otherWorkspace = await provisionTestWorkspace(db, ownerId, 'ws-mcp-moves-other');
    const channelId = await insertAccount('Other moves', otherWorkspace);
    const result = await callTool(agent, 'get_channel_queue', { channelId });
    expect(codeOf(result)).toBe('not_found');
  });
});

describe('reschedule_post', () => {
  it('moves a scheduled, approved post and replays the same key', async () => {
    const post = await scheduledPost();
    const local = inMinutes(180);
    const args = { ...moveArgs(post, local), idempotencyKey: randomUUID() };
    const first = await callTool(agent, 'reschedule_post', args);
    expect(first.isError).toBeUndefined();
    const moved = first.structuredContent as unknown as Status;
    expect(moved.scheduleLocal).toBe(Temporal.PlainDateTime.from(local).toString());
    const [destination] = moved.destinations;
    expect(destination?.state).toBe('scheduled');
    expect(destination?.scheduledAt).not.toBeNull();
    expect(destination?.scheduledAt).not.toBe(post.destinations[0]?.scheduledAt);
    expect(destination?.scheduledAt).toBe((await restPost(post.id)).destinations[0]?.scheduledAt);
    const again = await callTool(agent, 'reschedule_post', args);
    expect(again.structuredContent).toEqual(first.structuredContent);
  });

  it('needs an idempotency key', async () => {
    const post = await scheduledPost();
    const result = await callTool(agent, 'reschedule_post', moveArgs(post, inMinutes(180)));
    expect(codeOf(result)).toBe('idempotency_key_required');
  });

  it('answers version_conflict to a stale expectedVersion and keeps the old time', async () => {
    const post = await scheduledPost();
    const result = await callTool(agent, 'reschedule_post', {
      ...moveArgs(post, inMinutes(180), post.version - 1),
      idempotencyKey: randomUUID(),
    });
    expect(codeOf(result)).toBe('version_conflict');
    const after = await restPost(post.id);
    expect(after.scheduleLocal).toBe(post.scheduleLocal);
    expect(after.destinations[0]?.scheduledAt).toBe(post.destinations[0]?.scheduledAt);
  });
});

describe("TEN-01: moves on another workspace's post", () => {
  it('answers not_found for reschedule_post and unschedule_post', async () => {
    const { post } = await foreignPost();
    const postId = post.id;
    const body = { expectedVersion: post.version, scheduleLocal: inMinutes(180), scheduleTz: TZ };
    for (const [name, args] of [
      ['reschedule_post', { postId, body }],
      ['unschedule_post', { postId, body: { expectedVersion: post.version } }],
    ] as const) {
      const result = await callTool(agent, name, { ...args, idempotencyKey: randomUUID() });
      expect(codeOf(result)).toBe('not_found');
    }
  });
});

describe('unschedule_post', () => {
  it('takes a scheduled post back to draft', async () => {
    const post = await scheduledPost();
    const result = await tool('unschedule_post', {
      postId: post.id,
      body: { expectedVersion: post.version },
      idempotencyKey: randomUUID(),
    });
    expect(result.id).toBe(post.id);
    expect(result.scheduleMode).toBe('unscheduled');
    expect(result.destinations.map((d) => d.state)).toEqual(['draft']);
    expect((await restPost(post.id)).destinations[0]?.state).toBe('draft');
  });

  it('needs an idempotency key', async () => {
    const post = await scheduledPost();
    const result = await callTool(agent, 'unschedule_post', {
      postId: post.id,
      body: { expectedVersion: post.version },
    });
    expect(codeOf(result)).toBe('idempotency_key_required');
    expect((await restPost(post.id)).destinations[0]?.state).toBe('scheduled');
  });
});
