import { createHash, randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

export interface SeededSend {
  readonly position?: number;
  readonly state: 'open' | 'confirmed';
  readonly text?: string;
  readonly attemptId?: string;
  readonly sentSecondsAgo?: number;
  readonly refusal?: object;
}

// The record the broker would have written, for the destination's channel and content of now.
export async function insertSend(
  trx: TenantDb,
  destinationId: string,
  { position = 0, state, text = 'sent text', attemptId, sentSecondsAgo = 0, refusal }: SeededSend,
): Promise<string> {
  const sendId = randomUUID();
  await sql`
    insert into destination_sends (workspace_id, destination_id, position, role, social_account_id, provider,
        publish_type, settings, media, content_hash, frozen_at, rendered_text, rendered_sha256, state, run_id,
        send_id, attempt_id, opened_at, remote_id, refusal)
    select workspace_id, id, ${position}, ${position === 0 ? 'main' : 'thread'}, social_account_id, provider,
        publish_type, '{}', '[]', content_hash, frozen_at, ${text}, ${createHash('sha256').update(text).digest()},
        ${state}, gen_random_uuid(), ${sendId}, ${attemptId ?? null},
        now() - make_interval(secs => ${sentSecondsAgo}), ${state === 'confirmed' ? `r-${position}` : null},
        ${refusal === undefined ? null : JSON.stringify(refusal)}::jsonb
      from post_destinations where id = ${destinationId}
  `.execute(trx);
  return sendId;
}

const SEND_OF_ITEM: Readonly<Record<string, SeededSend['state']>> = {
  sending: 'open',
  unconfirmed: 'open',
  confirmed: 'confirmed',
};

// One part per state, in order. A failed or waiting part has nothing in doubt, so no record.
export async function insertSends(
  trx: TenantDb,
  destinationId: string,
  states: readonly string[],
): Promise<void> {
  for (const [position, item] of states.entries()) {
    const state = SEND_OF_ITEM[item];
    if (state !== undefined) await insertSend(trx, destinationId, { position, state });
  }
}
