import { randomBytes, randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ConsentTestSettings } from '../../../policy/approval-policy/consent/testing.ts';
import {
  breakSnapshot,
  CLI,
  fake,
  fixture,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from '../testing/harness.ts';
import type { Seeded } from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-claim-standing');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ required_approvals: 1 });
});

function setPolicy(change: { readonly required_approvals: number }) {
  return owner.withActor(CLI, (trx) =>
    trx
      .updateTable('approval_policies')
      .set({
        mode: change.required_approvals > 1 ? 'required' : 'none',
        required_approvals: change.required_approvals,
        allow_self_approval: true,
      })
      .where('workspace_id', '=', workspaceId)
      .where('brand_id', 'is', null)
      .execute(),
  );
}

interface Covered {
  readonly seeded: Seeded;
  readonly keyId: string;
  readonly standingId: string;
}

interface CoveredOptions {
  readonly betweenItems?: boolean;
  readonly provider?: string;
}

async function covered(options: CoveredOptions = {}): Promise<Covered> {
  const between = options.betweenItems === true;
  const items = between ? [{ role: 'thread' as const, text: 'Ďalej' }] : [];
  const seeded = await seed({ items, ...(options.provider ? { provider: options.provider } : {}) });
  return await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const key = await trx
      .insertInto('access_grants')
      .values({
        workspace_id: workspaceId,
        kind: 'api_key',
        name: 'Agent',
        sponsor_user_id: fixture.ownerUserId,
        scopes: ['posts:read', 'posts:draft', 'posts:schedule'],
        resource_scope: 'workspace',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const standing = await trx
      .insertInto('standing_approvals')
      .values({
        workspace_id: workspaceId,
        grant_id: key.id,
        social_account_id: seeded.accountId,
        granted_by_user_id: fixture.ownerUserId,
        created_at: sql<Date>`now() - interval '1 hour'`,
        window_start: sql<Date>`now() - interval '1 hour'`,
        window_end: sql<Date>`now() + interval '1 day'`,
        daily_cap: 5,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .updateTable('posts')
      .set({ created_by_grant_id: key.id })
      .where('id', '=', seeded.postId)
      .execute();
    await trx
      .updateTable('post_destinations')
      .set({
        scheduled_by_user_id: null,
        scheduled_by_grant_id: key.id,
        standing_approval_id: standing.id,
        ...(between ? { state: 'retry_wait', state_reason: 'chain_next' } : {}),
      })
      .where('id', '=', seeded.destinationId)
      .execute();
    return { seeded, keyId: key.id, standingId: standing.id };
  });
}

function revokeStanding(cover: Covered) {
  return owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await trx
      .updateTable('standing_approvals')
      .set({ revoked_at: sql<Date>`now()`, revoked_by_user_id: fixture.ownerUserId })
      .where('id', '=', cover.standingId)
      .execute();
  });
}

function pause(table: 'access_grants' | 'standing_approvals') {
  return (cover: Covered) =>
    owner.withActor({ kind: 'cli' }, (trx) =>
      trx
        .updateTable(table)
        .set({ paused_at: sql<Date>`now()` })
        .where('id', '=', table === 'access_grants' ? cover.keyId : cover.standingId)
        .execute(),
    );
}

function asConnection(cover: Covered, refreshExpires: 'past' | 'future') {
  return owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await trx
      .updateTable('access_grants')
      .set({ kind: 'oauth', oauth_client_id: randomUUID() })
      .where('id', '=', cover.keyId)
      .execute();
    await trx
      .insertInto('grant_tokens')
      .values({
        workspace_id: workspaceId,
        grant_id: cover.keyId,
        kind: 'refresh',
        key_id: randomBytes(8).toString('hex'),
        token_hash: randomBytes(32),
        hash_key_version: 1,
        family_id: randomUUID(),
        expires_at: sql<Date>`now() + ${refreshExpires === 'past' ? '-1 second' : '1 day'}::interval`,
      })
      .execute();
  });
}

function markMainLive(cover: Covered) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('destination_items')
      .values({
        workspace_id: workspaceId,
        destination_id: cover.seeded.destinationId,
        position: 0,
        role: 'main',
        state: 'confirmed',
        remote_id: 'live-main',
        send_started_at: new Date(),
        confirmed_at: new Date(),
      })
      .execute(),
  );
}

async function addRefusedReply(cover: Covered) {
  await updateDestination(cover.seeded, sql`state_reason = 'rate_limited'`);
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('destination_items')
      .values({
        workspace_id: workspaceId,
        destination_id: cover.seeded.destinationId,
        position: 1,
        role: 'thread',
        state: 'sending',
        send_started_at: new Date(),
      })
      .execute(),
  );
}

function itemStates(cover: Covered) {
  return owner.withActor(SYSTEM, async (trx) => {
    const rows = await trx
      .selectFrom('destination_items')
      .select('state')
      .where('destination_id', '=', cover.seeded.destinationId)
      .orderBy('position')
      .execute();
    return rows.map((row) => row.state);
  });
}

function destination(cover: Covered) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'standing_approval_id'])
      .where('id', '=', cover.seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

function voidedNotices(cover: Covered) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('notifications')
      .select('id')
      .where('user_id', '=', fixture.ownerUserId)
      .where('kind', '=', 'standing_approval.voided')
      .where('post_id', '=', cover.seeded.postId)
      .execute(),
  );
}

describe('a standing approval at the claim', () => {
  it('publishes a destination its cover still holds for', async () => {
    const cover = await covered();
    fake.script({ kind: 'publish', remoteId: 'r-standing' });
    await publish(cover.seeded);
    expect((await destination(cover)).state).toBe('published');
  });

  it('publishes for a connected agent whose sign-in is still live', async () => {
    const cover = await covered();
    await asConnection(cover, 'future');
    fake.script({ kind: 'publish', remoteId: 'r-connection' });
    await publish(cover.seeded);
    expect((await destination(cover)).state).toBe('published');
  });

  it.each([
    ['revoked', revokeStanding],
    ['a restore paused it', pause('standing_approvals')],
    ['a restore paused its agent', pause('access_grants')],
    ['its connection expired', (cover: Covered) => asConnection(cover, 'past')],
    ['the policy now asks for two approvals', () => setPolicy({ required_approvals: 2 })],
  ])('sends it back to draft when %s, without calling the network', async (_, lose) => {
    const cover = await covered();
    await lose(cover);
    const calls = fake.calls.length;
    await publish(cover.seeded);
    expect(await destination(cover)).toEqual({
      state: 'draft',
      state_reason: 'approval_voided',
      standing_approval_id: null,
    });
    expect(fake.calls.length).toBe(calls);
    expect(await voidedNotices(cover)).toHaveLength(1);
  });

  it('stops a thread waiting between items as blocked, binding kept', async () => {
    const cover = await covered({ betweenItems: true });
    await markMainLive(cover);
    await revokeStanding(cover);
    const calls = fake.calls.length;
    await publish(cover.seeded);
    expect(await destination(cover)).toEqual({
      state: 'blocked',
      state_reason: 'policy_denied',
      standing_approval_id: cover.standingId,
    });
    expect(fake.calls.length).toBe(calls);
    expect(await voidedNotices(cover)).toHaveLength(1);
  });

  it.each([
    ['its provider is gone', () => covered({ betweenItems: true, provider: 'gone_provider' })],
    [
      'its snapshot is unreadable',
      async () => {
        const cover = await covered({ betweenItems: true });
        await breakSnapshot(cover.seeded);
        return cover;
      },
    ],
  ])('blocks a live thread that lost its cover even when %s (ADR-0085)', async (_, make) => {
    const cover = await make();
    await markMainLive(cover);
    await revokeStanding(cover);
    await publish(cover.seeded);
    expect(await destination(cover)).toEqual({
      state: 'blocked',
      state_reason: 'policy_denied',
      standing_approval_id: cover.standingId,
    });
    expect(await voidedNotices(cover)).toHaveLength(1);
  });
});

const ENDED = ['destination.draft', 'destination.approval_voided', 'destination.blocked'];

function versionOf(cover: Covered) {
  return owner.withActor(SYSTEM, async (trx) => {
    const row = await trx
      .selectFrom('post_destinations')
      .select('version')
      .where('id', '=', cover.seeded.destinationId)
      .executeTakeFirstOrThrow();
    return row.version;
  });
}

function written(cover: Covered) {
  const id = cover.seeded.destinationId;
  return owner.withActor(SYSTEM, async (trx) => ({
    row: await trx
      .selectFrom('post_destinations')
      .select((eb) => [
        eb('frozen_at', 'is not', null).as('frozen'),
        eb('scheduled_at', 'is not', null).as('timed'),
      ])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
    audits: await trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'surface', 'error_code', 'args_summary'])
      .select(['decision', 'policy_version'])
      .where('resource_id', '=', id)
      .where('action', 'in', ENDED)
      .execute(),
    events: (
      await trx.selectFrom('webhook_events').select('type').where('subject_id', '=', id).execute()
    ).map((event) => event.type),
    items: (
      await trx
        .selectFrom('destination_items')
        .select('position')
        .where('destination_id', '=', id)
        .execute()
    ).length,
    notices: (
      await trx
        .selectFrom('notifications')
        .select('dedupe_key')
        .where('user_id', '=', fixture.ownerUserId)
        .where('kind', '=', 'standing_approval.voided')
        .where('post_id', '=', cover.seeded.postId)
        .execute()
    ).map((notice) => notice.dedupe_key),
  }));
}

describe('what the claim writes when the cover ends', () => {
  it('fails a reply the network’s rate limit refused, so nothing stays in flight', async () => {
    const cover = await covered({ betweenItems: true });
    await markMainLive(cover);
    await addRefusedReply(cover);
    await revokeStanding(cover);
    await publish(cover.seeded);
    expect((await destination(cover)).state).toBe('blocked');
    expect(await itemStates(cover)).toEqual(['confirmed', 'failed']);
  });

  it('unbinds a voided destination but keeps its freeze, audited as the worker without an event', async () => {
    const cover = await covered();
    await revokeStanding(cover);
    const version = await versionOf(cover);
    await publish(cover.seeded);
    expect(await written(cover)).toEqual({
      row: { frozen: true, timed: true },
      audits: [
        {
          action: 'destination.approval_voided',
          actor_kind: 'system',
          surface: 'worker',
          error_code: 'approval_voided',
          args_summary: { approval_source: 'standing', standing_approval_id: cover.standingId },
          decision: null,
          policy_version: null,
        },
      ],
      events: [],
      items: 0,
      notices: [`standing_voided:${cover.seeded.destinationId}:${version}`],
    });
  });

  it('names the standing approval when the consent is what is missing', async () => {
    const cover = await covered();
    fake.requireConsent(ConsentTestSettings);
    try {
      await publish(cover.seeded);
    } finally {
      fake.requireConsent(undefined);
    }
    expect((await written(cover)).audits).toMatchObject([
      {
        action: 'destination.approval_voided',
        args_summary: { approval_source: 'standing', standing_approval_id: cover.standingId },
      },
    ]);
  });

  it('audits a blocked destination as the worker and sends its event, items kept', async () => {
    const cover = await covered({ betweenItems: true });
    await markMainLive(cover);
    await revokeStanding(cover);
    const version = await versionOf(cover);
    await publish(cover.seeded);
    expect(await written(cover)).toEqual({
      row: { frozen: true, timed: true },
      audits: [
        {
          action: 'destination.blocked',
          actor_kind: 'system',
          surface: 'worker',
          error_code: 'policy_denied',
          args_summary: { approval_source: 'standing', standing_approval_id: cover.standingId },
          decision: null,
          policy_version: null,
        },
      ],
      events: ['destination.blocked'],
      items: 1,
      notices: [`standing_voided:${cover.seeded.destinationId}:${version}`],
    });
  });
});
