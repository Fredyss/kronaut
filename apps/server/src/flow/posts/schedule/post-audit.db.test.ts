import { randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { callTool } from '../../../actors/mcp/testing.ts';
import {
  addMember,
  decideCall,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
  withdrawCall,
} from '../../../steps/approvals/testing.ts';
import { assign, newBrand } from '../../../steps/brands/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  accountA,
  accountB,
  call,
  create,
  doc,
  draft,
  fetched,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  requested,
  SYSTEM,
  scheduleCall,
  scheduled,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;
let editor: Member;
let approver: Member;
let policy: { id: string; version: number };

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  editor = await addMember('audit-editor', false);
  approver = await addMember('audit-approver', true);
  policy = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('approval_policies')
      .set({ version: 7 })
      .where('workspace_id', '=', workspaceId)
      .where('brand_id', 'is', null)
      .returning(['id', 'version'])
      .executeTakeFirstOrThrow(),
  );
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
});

function trail(postId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'actor_id', 'surface', 'tool', 'post_version'])
      .select(['decision', 'policy_version', 'approval_request_id', 'args_summary', 'outcome'])
      .select(sql<boolean>`request_id is not null`.as('has_request'))
      .where('post_id', '=', internal(postId))
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
}

async function last(post: PostDto) {
  return (await trail(post.id)).at(-1);
}

function person(actorId: string) {
  return {
    ...{ actor_kind: 'user', actor_id: actorId, surface: 'ui', tool: null },
    ...{ decision: 'allow', policy_version: 7, outcome: 'ok', has_request: true },
  };
}

async function requestIdOf(post: PostDto) {
  return decodePublicId('approvalRequest', (await openRequestOf(post)).id);
}

async function edit(post: PostDto, auth: Member['auth'], change: object): Promise<PostDto> {
  const body = { expectedVersion: post.version, ...change };
  const response = await call('PATCH', `posts/${post.id}`, auth, body);
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

async function moved(post: PostDto, action: string, body: object = {}): Promise<PostDto> {
  const payload = { expectedVersion: post.version, ...body };
  const response = await call('POST', `posts/${post.id}/${action}`, editor.auth, payload);
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

describe('the audit log of an edit', () => {
  it('names the second member who rewrote a draft and the parts they changed, never the text', async () => {
    const post = await create(ownerAuth, draft());
    const edited = await edit(post, editor.auth, {
      title: 'Tajný názov',
      items: [{ doc: doc('Tajný text') }],
    });
    const row = await last(post);
    expect(row).toEqual({
      ...person(editor.id),
      action: 'post.updated',
      post_version: edited.version,
      approval_request_id: null,
      args_summary: { fields: ['title', 'items'] },
    });
    expect(JSON.stringify(row)).not.toContain('Tajný');
  });

  it('names only the parts that changed when every part is sent', async () => {
    const [a, b] = [accountA, accountB].map((id) => ({ accountId: id, publishType: 'post' }));
    const content = { title: 'Rovnaký', items: [{ doc: doc('Rovnaký text') }] };
    const post = await create(ownerAuth, { ...content, destinations: [a] });
    const fieldsOf = async () => (await last(post))?.args_summary;

    const same = await edit(post, editor.auth, { ...content, destinations: [a] });
    expect(await fieldsOf()).toMatchObject({ fields: [] });
    const added = await edit(same, editor.auth, { ...content, destinations: [a, b] });
    expect(await fieldsOf()).toMatchObject({ fields: ['destinations'] });
    const own = await edit(added, editor.auth, {
      ...content,
      variants: [{ items: [{ doc: doc('Pre kanál B') }] }],
      destinations: [a, { ...b, variant: 0 }],
    });
    expect(await fieldsOf()).toMatchObject({ fields: ['variants'] });
    await edit(own, editor.auth, { ...content, destinations: [a, b] });
    expect(await fieldsOf()).toMatchObject({ fields: ['variants'] });
  });

  it('names the channels when the same content brings a canceled post back', async () => {
    const content = { items: [{ doc: doc('Späť') }] };
    const destinations = [{ accountId: accountA, publishType: 'post' }];
    const post = await create(ownerAuth, { ...content, destinations });
    const canceled = await moved(post, 'cancel');
    const back = await edit(canceled, editor.auth, { ...content, destinations });
    expect(back.destinations.map((d) => d.state)).toEqual(['draft']);
    expect((await last(post))?.args_summary).toEqual({ fields: ['destinations'] });
  });

  it('names the approval request that the edit ended', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const requestId = await requestIdOf(post);
    await edit(post, editor.auth, { items: [{ doc: doc('Inak') }] });
    expect(await last(post)).toMatchObject({
      action: 'post.updated',
      actor_id: editor.id,
      approval_request_id: requestId,
      args_summary: { fields: ['items'], void_reason: 'content_changed' },
    });
  });

  it('writes no row for a refused edit', async () => {
    const post = await create(ownerAuth, draft());
    const stale = { expectedVersion: post.version + 1, title: 'x' };
    expect((await call('PATCH', `posts/${post.id}`, editor.auth, stale)).status).toBe(409);
    expect(await trail(post.id)).toEqual([]);
  });
});

describe('the audit log of an approval', () => {
  it('names who asked and who approved, with the request and the policy version', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(post);
    const requestId = decodePublicId('approvalRequest', request.id);
    expect(await trail(post.id)).toEqual([
      {
        ...person(ownerId),
        action: 'post.approval_requested',
        post_version: post.version,
        approval_request_id: requestId,
        args_summary: { schedule_bound: false },
      },
    ]);
    await decided(request, 'approve', approver.auth);
    expect(await last(post)).toEqual({
      ...person(approver.id),
      action: 'post.approval_decided',
      post_version: post.version,
      approval_request_id: requestId,
      args_summary: { decision: 'approve', state: 'approved' },
    });
  });

  it('tells an approval that is not enough yet from the one that closes the request', async () => {
    await setPolicy({ required_approvals: 2 });
    const post = await requested(await create(ownerAuth, draft()));
    await decided(await openRequestOf(post), 'approve', approver.auth);
    expect(await last(post)).toMatchObject({
      action: 'post.approval_decided',
      args_summary: { decision: 'approve', state: 'open' },
    });
  });

  it('names who rejected', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    await decided(await openRequestOf(post), 'reject', approver.auth);
    expect(await last(post)).toMatchObject({
      action: 'post.approval_decided',
      actor_id: approver.id,
      args_summary: { decision: 'reject', state: 'rejected' },
    });
  });

  it('writes no row for a refused decision', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const before = await trail(post.id);
    expect((await decideCall(await openRequestOf(post), 'approve', ownerAuth)).status).toBe(403);
    expect(await trail(post.id)).toEqual(before);
  });

  it('names who took the request back', async () => {
    const post = await requested(await create(ownerAuth, draft()), {}, editor.auth);
    const request = await openRequestOf(post);
    expect((await withdrawCall(request, editor.auth)).status).toBe(200);
    expect(await last(post)).toEqual({
      ...person(editor.id),
      action: 'post.approval_withdrawn',
      post_version: post.version,
      approval_request_id: decodePublicId('approvalRequest', request.id),
      args_summary: {},
    });
  });
});

describe('the audit log of a schedule', () => {
  it('names the member and that the policy asked for no approval', async () => {
    await setPolicy({ mode: 'none' });
    const post = await scheduled(await create(ownerAuth, draft()));
    expect(await last(post)).toEqual({
      ...person(ownerId),
      action: 'destination.scheduled',
      post_version: post.version,
      approval_request_id: null,
      args_summary: { mode: 'instant', approval_source: 'exempt' },
    });
  });

  it('names the tool and the approved request when a key schedules through MCP', async () => {
    const auth = await insertGrant({
      scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
    });
    const post = await requested(await create(auth, draft()), {}, auth);
    const requestId = await requestIdOf(post);
    await decided(await openRequestOf(post), 'approve', approver.auth);
    const ready = await fetched(post);
    const result = await callTool(auth, 'schedule_approved_post', {
      postId: post.id,
      body: {
        expectedVersion: ready.version,
        mode: 'instant',
        scheduleLocal: inMinutes(120),
        scheduleTz: TZ,
      },
      idempotencyKey: randomUUID(),
    });
    expect(result.isError).toBeUndefined();
    expect(await last(post)).toMatchObject({
      action: 'destination.scheduled',
      actor_kind: 'grant',
      surface: 'mcp',
      tool: 'schedule_approved_post',
      has_request: true,
      policy_version: 7,
      approval_request_id: requestId,
      args_summary: { mode: 'instant', approval_source: 'request' },
    });
  });

  it('writes no row for a schedule that still needs an approval', async () => {
    const post = await create(ownerAuth, draft());
    const body = { mode: 'instant', scheduleLocal: inMinutes(120), scheduleTz: TZ };
    expect((await scheduleCall(post, body)).status).toBe(403);
    expect(await trail(post.id)).toEqual([]);
  });

  it('names who moved the post and who took its time away', async () => {
    await setPolicy({ mode: 'none' });
    const post = await scheduled(await create(ownerAuth, draft()));
    const later = { scheduleLocal: inMinutes(240), scheduleTz: TZ };
    const rescheduled = await moved(post, 'reschedule', later);
    expect(await last(post)).toEqual({
      ...person(editor.id),
      action: 'destination.rescheduled',
      post_version: rescheduled.version,
      approval_request_id: null,
      args_summary: { mode: 'instant', approval_source: 'exempt' },
    });
    await moved(rescheduled, 'unschedule');
    expect(await last(post)).toEqual({
      ...person(editor.id),
      action: 'destination.unscheduled',
      post_version: rescheduled.version,
      approval_request_id: null,
      args_summary: {},
    });
    expect((await trail(post.id)).map((row) => row.action)).toEqual([
      'destination.scheduled',
      'destination.rescheduled',
      'destination.unscheduled',
    ]);
  });

  it('names every policy when the channels fall under different ones', async () => {
    await setPolicy({ mode: 'none' });
    const brand = await newBrand('Audit');
    await assign(accountB, brand);
    const values = {
      ...{ mode: 'none', requiredApprovals: 1 },
      ...{ allowSelfApproval: true, allowReviewerLinks: false, rescheduleToleranceMin: 0 },
    };
    const path = `approval-policy/brands/${brand.id}`;
    expect((await call('PUT', path, ownerAuth, values)).status).toBe(200);
    const [a, b] = [accountA, accountB].map((id) => ({ accountId: id, publishType: 'post' }));
    const post = await create(ownerAuth, { ...draft(), destinations: [a, b] });
    await scheduled(post);
    const rows = await trail(post.id);
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row).toMatchObject({
        policy_version: null,
        args_summary: { policy_count: 2, policies: expect.arrayContaining([policy]) },
      });
    }
  });
});
