import { createHash } from 'node:crypto';
import type { PublishItem } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { SendKey } from '../../records/sends/read.ts';
import { sameChannel, sameContent, standingOf } from '../../records/sends/standing.ts';
import { jsonb } from '../../steps/publish/chain.ts';
import type { Content } from './content.ts';
import type { LockedDestination, LockedPart } from './lock.ts';

function describe(item: PublishItem, text: string, content: Content, dest: LockedDestination) {
  const rendered = text.normalize('NFC');
  return {
    settings: jsonb(content.resolved.destination.settings),
    media: sql<never>`${JSON.stringify(item.media)}::jsonb`,
    content_hash: dest.content_hash as Buffer,
    frozen_at: dest.frozen_at as Date,
    rendered_text: rendered,
    rendered_sha256: createHash('sha256').update(rendered, 'utf8').digest(),
  };
}

// Scheduling anew freezes anew, so the time tells a new schedule from another try of the same one.
function isPrepared(part: LockedPart | undefined, dest: LockedDestination): boolean {
  return (
    part !== undefined &&
    part.rendered_text !== null &&
    part.frozen_at?.getTime() === dest.frozen_at?.getTime() &&
    sameChannel(part, dest) &&
    sameContent(part, dest)
  );
}

export interface Preparing {
  readonly key: SendKey;
  readonly dest: LockedDestination;
  readonly content: Content;
  readonly parts: readonly LockedPart[];
}

export function unprepared({ dest, content, parts }: Preparing): readonly PublishItem[] {
  return content.items.filter((item) => {
    const part = parts.find((one) => one.position === item.position);
    return standingOf(part, dest) === 'free' && !isPrepared(part, dest);
  });
}

// Stores what each part that may be sent will say. A part that may be live keeps what was sent.
export async function prepareParts(
  trx: TenantDb,
  preparing: Preparing,
  texts: ReadonlyMap<number, string>,
): Promise<void> {
  const { key, dest, content, parts } = preparing;
  for (const item of unprepared(preparing)) {
    const before = parts.find((part) => part.position === item.position);
    const moved = before !== undefined && !sameChannel(before, dest);
    const said = {
      role: item.role,
      social_account_id: dest.social_account_id,
      provider: dest.provider,
      publish_type: dest.publish_type,
      ...describe(item, texts.get(item.position) ?? item.text, content, dest),
      provider_state: sql<never>`'{}'::jsonb`,
      run_id: null,
      ...(moved ? { basis: 'new', refusal: null, attempt_id: null } : {}),
    };
    await trx
      .insertInto('destination_sends')
      .values({
        workspace_id: key.workspaceId,
        destination_id: key.destinationId,
        position: item.position,
        ...said,
        state: 'ready',
        basis: 'new',
      })
      .onConflict((oc) =>
        oc.columns(['workspace_id', 'destination_id', 'position']).doUpdateSet(said),
      )
      .execute();
  }
}

export interface ResendPart {
  readonly rendered_text: string;
  readonly provider_state: unknown;
}

// The next run of the same confirmed re-send goes on with it; anything older is dropped.
export async function prepareResend(
  trx: TenantDb,
  { key, dest, content }: Preparing,
  part: { readonly item: PublishItem; readonly text: string; readonly runId: string },
): Promise<ResendPart> {
  const { item, runId } = part;
  const rows = trx
    .selectFrom('destination_resends')
    .select(['send_id', 'content_hash', 'frozen_at', 'rendered_text', 'provider_state'])
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .where('position', '=', item.position)
    .forUpdate();
  const kept = await rows.executeTakeFirst();
  const same =
    kept !== undefined &&
    kept.send_id === dest.resend_send_id &&
    kept.frozen_at.getTime() === dest.frozen_at?.getTime() &&
    dest.content_hash !== null &&
    kept.content_hash.equals(dest.content_hash);
  if (same) {
    await trx
      .updateTable('destination_resends')
      .set({ run_id: runId })
      .where('workspace_id', '=', key.workspaceId)
      .where('destination_id', '=', key.destinationId)
      .where('position', '=', item.position)
      .execute();
    return kept;
  }
  await dropResends(trx, key);
  const said = describe(item, part.text, content, dest);
  await trx
    .insertInto('destination_resends')
    .values({
      workspace_id: key.workspaceId,
      destination_id: key.destinationId,
      position: item.position,
      send_id: dest.resend_send_id as string,
      run_id: runId,
      ...said,
    })
    .execute();
  return { rendered_text: said.rendered_text, provider_state: {} };
}

async function dropResends(trx: TenantDb, key: SendKey): Promise<void> {
  await trx
    .deleteFrom('destination_resends')
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .execute();
}
