import type { UserPrincipal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../errors.ts';
import type { SessionInfo } from '../request.ts';
import { type Bound, bindUserForWrite, sessionOpen } from './principal.ts';

export async function bindWriter(
  trx: TenantDb,
  workspaceId: string,
  session: SessionInfo,
): Promise<Bound<UserPrincipal>> {
  if (!(await sessionOpen(trx, session))) {
    throw new HttpError('unauthenticated', 'Sign in to continue.');
  }
  const caller = await bindUserForWrite(trx, workspaceId, session);
  if (caller === null) throw new HttpError('not_found', 'Not found.');
  return caller;
}
