import { createHash } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import * as z from 'zod';
import { CONNECT_TTL_SECONDS } from '../../base/broker/channel-actions.ts';

const RouteSchema = z.object({ workspace_id: z.guid() });

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export function routeKey(stateHash: string): string {
  return `oauth:${stateHash}`;
}

// The network's callback names no workspace. This entry only says where to look: the broker holds the connect itself
// and checks the person, the session and the network against it.
export async function keepRoute(
  trx: TenantDb,
  stateHash: string,
  workspaceId: string,
): Promise<void> {
  await trx
    .insertInto('ephemeral_kv')
    .values({
      key: routeKey(stateHash),
      value: JSON.stringify({ workspace_id: workspaceId }),
      expires_at: sql<Date>`now() + make_interval(secs => ${CONNECT_TTL_SECONDS})`,
    })
    .execute();
}

export async function takeRoute(trx: TenantDb, state: string): Promise<string | null> {
  const row = await trx
    .deleteFrom('ephemeral_kv')
    .where('key', '=', routeKey(sha256Hex(state)))
    .where('expires_at', '>', sql<Date>`now()`)
    .returning('value')
    .executeTakeFirst();
  const parsed = RouteSchema.safeParse(row?.value);
  return parsed.success ? parsed.data.workspace_id : null;
}
