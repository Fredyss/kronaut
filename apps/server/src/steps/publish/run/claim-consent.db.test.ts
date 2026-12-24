import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CONSENT, ConsentTestSettings } from '../../../policy/approval-policy/consent/testing.ts';
import {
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
import type { Seeded } from '../testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-claim-consent');
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

afterEach(() => {
  fake.requireConsent(undefined);
});

function destination(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'content_hash'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

async function consentGiven(seeded: Seeded, settings: unknown = CONSENT): Promise<void> {
  const { content_hash } = await destination(seeded);
  if (content_hash === null) throw new Error('a seeded destination is frozen');
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await trx
      .insertInto('destination_consents')
      .values({
        workspace_id: workspaceId,
        destination_id: seeded.destinationId,
        content_hash,
        content_hash_v: 1,
        settings: JSON.stringify(settings),
        via: 'schedule',
        user_id: fixture.ownerUserId,
      })
      .execute();
  });
}

function failedPermanently(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('publish_attempts')
      .values({
        workspace_id: workspaceId,
        destination_id: seeded.destinationId,
        attempt_no: 99,
        kind: 'publish',
        worker_id: 'test',
        post_version: 1,
        outcome: 'permanent',
        finished_at: sql<Date>`now()`,
      })
      .execute(),
  );
}

describe('consent at the claim', () => {
  it('passes the counted consent to the provider', async () => {
    fake.requireConsent(ConsentTestSettings);
    const seeded = await seed();
    await consentGiven(seeded);
    fake.script({ kind: 'publish', remoteId: 'r-consent' });
    await publish(seeded);
    expect((await destination(seeded)).state).toBe('published');
    expect(fake.calls.at(-1)?.consent).toEqual(CONSENT);
  });

  it('returns a destination without consent to draft and sends nothing', async () => {
    fake.requireConsent(ConsentTestSettings);
    const seeded = await seed();
    const calls = fake.calls.length;
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'draft',
      state_reason: 'approval_voided',
    });
    expect(fake.calls.length).toBe(calls);
  });

  it('audits a destination it returns to draft for missing consent', async () => {
    fake.requireConsent(ConsentTestSettings);
    const seeded = await seed();
    await publish(seeded);
    const rows = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'actor_kind', 'surface', 'approval_request_id', 'args_summary'])
        .select(['decision', 'policy_version'])
        .where('resource_id', '=', seeded.destinationId)
        .execute(),
    );
    expect(rows).toEqual([
      {
        action: 'destination.approval_voided',
        actor_kind: 'system',
        surface: 'worker',
        approval_request_id: null,
        args_summary: { approval_source: 'exempt' },
        decision: null,
        policy_version: null,
      },
    ]);
  });

  it('does not count consent given before a permanent failure', async () => {
    fake.requireConsent(ConsentTestSettings);
    const seeded = await seed();
    await consentGiven(seeded);
    await failedPermanently(seeded);
    await publish(seeded);
    expect((await destination(seeded)).state_reason).toBe('approval_voided');
  });

  it('does not count stored choices the provider no longer accepts', async () => {
    fake.requireConsent(ConsentTestSettings);
    const seeded = await seed();
    await consentGiven(seeded, { privacyLevel: 'FRIENDS', allowComment: false });
    await publish(seeded);
    expect((await destination(seeded)).state_reason).toBe('approval_voided');
  });

  it('passes no consent for a provider that needs none', async () => {
    const seeded = await seed();
    fake.script({ kind: 'publish', remoteId: 'r-plain' });
    await publish(seeded);
    expect(fake.calls.at(-1)?.consent).toBeUndefined();
  });
});
