import type { UserPrincipal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../errors.ts';
import type { SessionInfo } from '../request.ts';
import { type Bound, bindUserForWrite, holdMembership, sessionOpen } from './principal.ts';

type Session = Pick<SessionInfo, 'sessionId' | 'userId'>;

async function requireOpenSession(trx: TenantDb, session: Session): Promise<void> {
  if (!(await sessionOpen(trx, session))) {
    throw new HttpError('unauthenticated', 'Sign in to continue.');
  }
}

// For what changes a workspace that may be closed, where nobody can be bound: the caller reads the role itself.
export async function holdMember(
  trx: TenantDb,
  workspaceId: string,
  session: Session,
): Promise<void> {
  await requireOpenSession(trx, session);
  await holdMembership(trx, workspaceId, session.userId);
}

export async function bindWriter(
  trx: TenantDb,
  workspaceId: string,
  session: SessionInfo,
): Promise<Bound<UserPrincipal>> {
  await requireOpenSession(trx, session);
  const caller = await bindUserForWrite(trx, workspaceId, session);
  if (caller === null) throw new HttpError('not_found', 'Not found.');
  return caller;
}
