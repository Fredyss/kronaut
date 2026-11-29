import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext, SessionInfo } from '../../base/http/request.ts';

export interface SecurityEvent {
  readonly kind: string;
  readonly userId: string | null;
  readonly detail: Readonly<Record<string, string>>;
}

export async function recordEvent(
  trx: TenantDb,
  ctx: RequestContext,
  { kind, userId, detail }: SecurityEvent,
): Promise<void> {
  await trx
    .insertInto('security_events')
    .values({
      kind,
      user_id: userId,
      ip_prefix: ctx.ipPrefix,
      detail: JSON.stringify(detail),
      occurred_at: toDate(ctx.now),
    })
    .execute();
}

export function requireSession(ctx: RequestContext): SessionInfo {
  if (ctx.session === null) throw new HttpError('internal', 'The route needs a session.');
  return ctx.session;
}
