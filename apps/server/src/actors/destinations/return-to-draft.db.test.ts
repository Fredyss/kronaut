import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { auditsAbout } from '../../access/audit/testing.ts';
import {
  type Auth,
  CLI,
  errorOf,
  fake,
  grantAuth,
  owner,
  ownerAuth,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { ConsentTestSettings } from '../../policy/approval-policy/consent/testing.ts';
import { insertSends } from '../../records/sends/testing.ts';
import { act, destinationRow, type InState, ok, postIn } from './testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

afterEach(() => {
  fake.requireConsent(undefined);
});

function returnToDraft(target: InState, auth: Auth = grantAuth) {
  return act(target, 'return-to-draft', {}, auth);
}

async function failedWithConsent(): Promise<InState> {
  const target = await postIn('failed');
  fake.requireConsent(ConsentTestSettings);
  return target;
}

function frozenColumns(destinationId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state_reason', 'frozen_at', 'content_hash', 'approval_request_id', 'run_at'])
      .where('id', '=', destinationId)
      .executeTakeFirstOrThrow(),
  );
}

function markItem(target: InState, state: 'sending' | 'confirmed' | 'unconfirmed') {
  return owner.withActor(SYSTEM, async (trx) => {
    await trx
      .insertInto('destination_items')
      .values({
        workspace_id: workspaceId,
        destination_id: target.destinationId,
        position: 0,
        role: 'main',
        state,
        send_started_at: new Date(),
        remote_id: state === 'confirmed' ? 'r-1' : null,
      })
      .execute();
    await insertSends(trx, target.destinationId, [state]);
  });
}

describe('destinations.return_to_draft', () => {
  it('takes a failed consent destination back to an unscheduled draft', async () => {
    const target = await failedWithConsent();
    const post = await ok(await returnToDraft(target));
    expect(post.destinations[0]?.state).toBe('draft');
    expect(await frozenColumns(target.destinationId)).toEqual({
      state_reason: 'unscheduled',
      frozen_at: null,
      content_hash: null,
      approval_request_id: null,
      run_at: null,
    });
    const returned = (
      await owner.withActor(SYSTEM, (trx) => auditsAbout(trx, target.destinationId))
    ).filter((a) => a.action === 'destination.returned_to_draft');
    expect(returned).toEqual([
      expect.objectContaining({ decision: 'allow', policy_version: expect.any(Number) }),
    ]);
  });

  it('refuses a provider that needs no consent', async () => {
    const target = await postIn('failed');
    const response = await returnToDraft(target);
    expect(response.status).toBe(409);
    expect((await destinationRow(target.destinationId)).state).toBe('failed');
  });

  it('is refused to a key once someone asked to cancel, not to a person', async () => {
    const target = await failedWithConsent();
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ cancel_requested_at: new Date() })
        .where('id', '=', target.destinationId)
        .executeTakeFirstOrThrow(),
    );
    const refused = await returnToDraft(target);
    expect(refused.status).toBe(409);
    expect((await errorOf(refused)).code).toBe('conflict');
    expect((await destinationRow(target.destinationId)).state).toBe('failed');
    await ok(await returnToDraft(target, ownerAuth));
  });

  it('refuses one that a restore holds, to a person too (RES-02)', async () => {
    const target = await failedWithConsent();
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ restore_held: true })
        .where('id', '=', target.destinationId)
        .execute(),
    );
    const response = await returnToDraft(target, ownerAuth);
    expect(response.status).toBe(409);
    expect(await errorOf(response)).toMatchObject({ code: 'destination_live' });
  });

  it('refuses a destination that is not failed', async () => {
    const target = await postIn('blocked');
    fake.requireConsent(ConsentTestSettings);
    expect((await returnToDraft(target)).status).toBe(409);
  });

  it.each(['sending', 'confirmed', 'unconfirmed'] as const)(
    'refuses a destination with a %s item',
    async (state) => {
      const target = await failedWithConsent();
      await markItem(target, state);
      const response = await returnToDraft(target);
      expect(response.status).toBe(409);
      expect((await errorOf(response)).code).toBe('destination_live');
    },
  );
});
