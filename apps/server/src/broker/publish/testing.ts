import { randomUUID } from 'node:crypto';
import { sql } from 'kysely';
import type { BrokerInput } from '../../base/broker/actions.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import {
  db,
  deps,
  fake,
  owner,
  SYSTEM,
  seed,
  sends,
  updateDestination,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded, SeedOptions } from '../../steps/publish/testing.ts';

// The app's claim without its checks, so a test can ask for what a broken or taken-over app would.
export async function take(seeded: Seeded, position = 0): Promise<string> {
  const attemptId = randomUUID();
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`
      update publish_attempts set finished_at = now(), outcome = 'retry_not_sent'
       where destination_id = ${seeded.destinationId} and finished_at is null
    `.execute(trx);
    await sql`
      insert into publish_attempts (workspace_id, id, destination_id, attempt_no, item_position, kind, worker_id,
                                    post_version)
      select ${workspaceId}, ${attemptId}, ${seeded.destinationId}, coalesce(max(attempt_no), 0) + 1, ${position},
             'publish', 'test-worker', 1
        from publish_attempts where destination_id = ${seeded.destinationId}
    `.execute(trx);
  });
  await updateDestination(
    seeded,
    sql`state = 'publishing', version = version + 1, claimed_attempt_id = ${attemptId},
        lease_until = now() + interval '10 minutes'`,
  );
  return attemptId;
}

export interface Asking extends Partial<BrokerInput<'publish.run'>> {
  readonly broker?: BrokerClient;
  readonly gone?: AbortSignal;
}

export async function run(seeded: Seeded, { broker = deps.broker, gone, ...input }: Asking = {}) {
  const attemptId = input.attemptId ?? (await take(seeded, input.position));
  const outcome = await broker.call(
    'publish.run',
    {
      workspaceId,
      destinationId: seeded.destinationId,
      position: 0,
      afterRefresh: false,
      media: [],
      ...input,
      attemptId,
    },
    gone,
  );
  return outcome.kind === 'answer' ? outcome.answer : outcome;
}

export async function check(seeded: Seeded, { position = 0, poll = false } = {}) {
  const outcome = await deps.broker.call('publish.check', {
    workspaceId,
    destinationId: seeded.destinationId,
    position,
    poll,
  });
  return outcome.kind === 'answer' ? outcome.answer : outcome;
}

export async function record(seeded: Seeded, position = 0) {
  return (await sends(seeded)).find((part) => part.position === position);
}

export async function sendIdOf(seeded: Seeded, position = 0): Promise<string> {
  const sendId = (await record(seeded, position))?.send_id;
  if (typeof sendId !== 'string') throw new Error('the part was never sent');
  return sendId;
}

// What the app writes once a person confirmed the re-send.
export function confirmResend(seeded: Seeded, sendId: string | null): Promise<unknown> {
  return updateDestination(seeded, sql`resend_send_id = ${sendId}`);
}

export const SETTLED = { kind: 'settled' };
export const refused = (reason: string) => ({ kind: 'refused', reason });
export const invalid = { kind: 'invalid', code: 'snapshot_invalid' };

// How often a public step was let through, over every post of the test file.
export const publicSteps = () =>
  fake.calls.flatMap((call) => call.events).filter((event) => event === 'public').length;

export function setAccount(accountId: string, assignments: ReturnType<typeof sql>) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update social_accounts set ${assignments} where id = ${accountId}`.execute(trx),
  );
}

export function setApp(accountId: string, status: string) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`
      update provider_apps set status = ${status}
       where id = (select provider_app_id from social_accounts where id = ${accountId})
    `.execute(trx),
  );
}

export function setContent(seeded: Seeded, position = 0) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`
      update destination_sends set content_hash = sha256('other'::bytea)
       where destination_id = ${seeded.destinationId} and position = ${position}
    `.execute(trx),
  );
}

// The app may delete a post, and then make another one whose destination has the same id.
export async function remake(old: Seeded, options: SeedOptions = {}): Promise<Seeded> {
  await db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx.deleteFrom('posts').where('id', '=', old.postId).execute(),
  );
  return await seed({ ...options, destinationId: old.destinationId });
}
