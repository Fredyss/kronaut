import { randomBytes, randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  breakSnapshot,
  CLI,
  createUser,
  fake,
  fixture,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  workspaceId,
} from '../testing/harness.ts';
import { SEED_TEXT, type Seeded } from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-claim-approval');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy('none');
});

function setPolicy(mode: 'none' | 'required') {
  return owner.withActor(CLI, (trx) =>
    trx
      .updateTable('approval_policies')
      .set({ mode })
      .where('workspace_id', '=', workspaceId)
      .where('brand_id', 'is', null)
      .execute(),
  );
}

function destination(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .selectAll()
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

function trail(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'actor_id', 'surface', 'error_code'])
      .select(['post_id', 'post_version', 'social_account_ids'])
      .select(['approval_request_id', 'args_summary', 'decision', 'policy_version'])
      .where('resource_id', '=', seeded.destinationId)
      .execute(),
  );
}

interface BoundRequest {
  readonly state: 'approved' | 'withdrawn';
  readonly contentHash?: Buffer;
}

async function bindRequest(seeded: Seeded, request: BoundRequest): Promise<void> {
  const { content_hash } = await destination(seeded);
  const hash = request.contentHash ?? content_hash;
  if (hash === null) throw new Error('a seeded destination is frozen');
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const { id } = await trx
      .insertInto('approval_requests')
      .values({
        workspace_id: workspaceId,
        post_id: seeded.postId,
        post_version: 1,
        content_hash: hash,
        content_hash_v: 1,
        policy_snapshot: '{}',
        required_approvals: 1,
        state: request.state,
        resolved_at: sql<Date>`now()`,
        requested_by_user_id: fixture.ownerUserId,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('approval_request_destinations')
      .values({
        workspace_id: workspaceId,
        request_id: id,
        destination_id: seeded.destinationId,
        content_hash: hash,
        schedule_bound: false,
      })
      .execute();
    await trx
      .updateTable('post_destinations')
      .set({ approval_request_id: id, approval_schedule_bound: false })
      .where('id', '=', seeded.destinationId)
      .execute();
  });
}

async function editorSeed(): Promise<Seeded> {
  const editorId = await createUser(`editor-${Date.now()}`);
  await owner.withActor(CLI, (trx) =>
    trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: editorId, role: 'editor' })
      .execute(),
  );
  const seeded = await seed({ schedulerId: editorId });
  await owner.withActor(CLI, (trx) =>
    trx.deleteFrom('memberships').where('user_id', '=', editorId).execute(),
  );
  return seeded;
}

type Agent = 'key' | 'paused key' | 'connected' | 'expired connection';

async function agentSeed(agent: Agent): Promise<Seeded> {
  const connection = agent === 'connected' || agent === 'expired connection';
  const seeded = await seed();
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const { id } = await trx
      .insertInto('access_grants')
      .values({
        workspace_id: workspaceId,
        kind: connection ? 'oauth' : 'api_key',
        oauth_client_id: connection ? randomUUID() : null,
        name: 'Agent',
        sponsor_user_id: fixture.ownerUserId,
        scopes: ['posts:schedule'],
        resource_scope: 'workspace',
        paused_at: agent === 'paused key' ? sql<Date>`now()` : null,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .updateTable('post_destinations')
      .set({ scheduled_by_user_id: null, scheduled_by_grant_id: id })
      .where('id', '=', seeded.destinationId)
      .execute();
    if (connection) {
      await trx
        .insertInto('grant_tokens')
        .values({
          workspace_id: workspaceId,
          grant_id: id,
          kind: 'refresh',
          key_id: randomBytes(8).toString('hex'),
          token_hash: randomBytes(32),
          hash_key_version: 1,
          family_id: randomUUID(),
          expires_at: sql<Date>`now() + ${agent === 'connected' ? '1 day' : '-1 second'}::interval`,
        })
        .execute();
    }
  });
  return seeded;
}

async function tamperText(seeded: Seeded, text: string): Promise<void> {
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const { numUpdatedRows } = await trx
      .updateTable('post_revisions')
      .set({
        snapshot: sql`jsonb_set(snapshot, '{variants,0,items,0,doc,content,0,content,0,text}',
                                to_jsonb(${text}::text), false)`,
      })
      .where('post_id', '=', seeded.postId)
      .where(sql<boolean>`snapshot::text like ${`%${SEED_TEXT}%`}`)
      .executeTakeFirst();
    expect(numUpdatedRows).toBe(1n);
  });
}

const OTHER_HASH = Buffer.alloc(32, 7);

describe('scheduling permission at the claim', () => {
  it('publishes content its approved request covers under a required policy', async () => {
    await setPolicy('required');
    const seeded = await seed();
    await bindRequest(seeded, { state: 'approved' });
    fake.script({ kind: 'publish', remoteId: 'r-approved' });
    await publish(seeded);
    expect((await destination(seeded)).state).toBe('published');
  });

  it('blocks when the request is no longer approved under a required policy', async () => {
    await setPolicy('required');
    const seeded = await seed();
    await bindRequest(seeded, { state: 'withdrawn' });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'blocked',
      state_reason: 'policy_denied',
    });
  });

  it('returns content the approval no longer covers to draft and unbinds it', async () => {
    const seeded = await seed();
    await bindRequest(seeded, { state: 'approved', contentHash: OTHER_HASH });
    const calls = fake.calls.length;
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
      approval_request_id: null,
      approval_schedule_bound: null,
      approved_scheduled_local: null,
      approved_scheduled_tz: null,
      approved_tolerance_min: null,
    });
    expect(fake.calls.length).toBe(calls);
  });

  it('records the worker and the lost request when it sends the destination back to draft', async () => {
    const seeded = await seed();
    await bindRequest(seeded, { state: 'approved', contentHash: OTHER_HASH });
    const { social_account_id, approval_request_id } = await destination(seeded);
    expect(approval_request_id).not.toBeNull();
    await publish(seeded);
    expect(await trail(seeded)).toEqual([
      {
        action: 'destination.approval_voided',
        actor_kind: 'system',
        actor_id: null,
        surface: 'worker',
        error_code: 'approval_voided',
        post_id: seeded.postId,
        post_version: 1,
        social_account_ids: [social_account_id],
        approval_request_id,
        decision: null,
        policy_version: null,
        args_summary: { approval_source: 'request' },
      },
    ]);
  });

  it('rehashes the frozen content, so text changed in the database is never sent (APR-02)', async () => {
    const seeded = await seed();
    await bindRequest(seeded, { state: 'approved' });
    await tamperText(seeded, 'Tampered');
    const calls = fake.calls.length;
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
      approval_request_id: null,
    });
    expect(fake.calls.length).toBe(calls);
  });

  it.each(['key', 'connected'] as const)(
    'publishes a post a person approved and a %s agent scheduled',
    async (agent) => {
      const seeded = await agentSeed(agent);
      await bindRequest(seeded, { state: 'approved' });
      fake.script({ kind: 'publish', remoteId: `r-${agent}` });
      await publish(seeded);
      expect((await destination(seeded)).state).toBe('published');
    },
  );

  it.each([
    ['is paused (RES-01)', 'paused key'],
    ['has an expired sign-in', 'expired connection'],
  ] as const)('blocks a post a person approved while its agent %s', async (_, agent) => {
    const seeded = await agentSeed(agent);
    await bindRequest(seeded, { state: 'approved' });
    const calls = fake.calls.length;
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'blocked',
      state_reason: 'policy_denied',
    });
    expect(fake.calls.length).toBe(calls);
  });

  it('reports a lost scheduler before voided content', async () => {
    const seeded = await editorSeed();
    await bindRequest(seeded, { state: 'approved', contentHash: OTHER_HASH });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'blocked',
      state_reason: 'policy_denied',
      approval_request_id: expect.any(String),
    });
  });

  it('returns voided content to draft before it finds the provider gone', async () => {
    const seeded = await seed({ provider: 'gone_provider' });
    await bindRequest(seeded, { state: 'approved', contentHash: OTHER_HASH });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
    });
  });

  it('fails an unreadable snapshot before it compares the approved content', async () => {
    const seeded = await seed();
    await bindRequest(seeded, { state: 'approved', contentHash: OTHER_HASH });
    await breakSnapshot(seeded);
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'failed',
      state_reason: 'permanent_error',
      last_error_code: 'snapshot_invalid',
    });
  });
});
