import { type Action, authorize } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { denyError, HttpError } from '../errors.ts';
import type { RequestContext } from '../request.ts';
import { bindUserForWrite, sessionOpen } from './principal.ts';

type Caller = Pick<RequestContext, 'session' | 'now'>;

export async function requireOpenSession(trx: TenantDb, session: Caller['session']): Promise<void> {
  if (session === null || !(await sessionOpen(trx, session.sessionId))) {
    throw new HttpError('unauthenticated', 'Sign in to continue.');
  }
}

// For a write that follows an outside call: the request itself was authorized before the call.
export async function authorizeWrite(
  trx: TenantDb,
  { session, now }: Caller,
  action: Action,
  workspaceId: string,
): Promise<void> {
  if (session === null) throw new Error(`${action} is authorized for a write without a session`);
  await requireOpenSession(trx, session);
  const caller = await bindUserForWrite(trx, workspaceId, session);
  if (caller === null) throw new HttpError('not_found', 'Not found.');
  const { principal, accessScope } = caller;
  const scopeInput = accessScope === undefined ? {} : { accessScope };
  const decision = authorize(principal, action, { workspaceId }, { now, ...scopeInput });
  if (decision.kind !== 'allow') {
    throw denyError(decision.kind === 'deny' ? decision.code : 'out_of_scope');
  }
}
