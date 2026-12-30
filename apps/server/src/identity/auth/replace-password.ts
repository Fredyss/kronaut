import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent, underLock } from './events.ts';
import { openSession } from './open-session.ts';
import { hashPassword, replacementProblem } from './password.ts';
import { revokeAllSessions } from './revoke-sessions.ts';
import type { AuthDeps } from './routes.ts';
import type { LockedAccount } from './second-factor/account.ts';
import { replacePasswordHash } from './store.ts';

// Answers the token of the session that an account gets with its first password.
export async function replacePassword(
  trx: TenantDb,
  deps: AuthDeps,
  arrived: RequestContext,
  { account, password }: { readonly account: LockedAccount; readonly password: string },
): Promise<string | null | 'lost'> {
  const { userId } = account;
  const ctx = underLock(deps, arrived);
  const problem = await replacementProblem(account.passwordHash, password);
  if (problem !== null) {
    throw new HttpError('unprocessable', 'The password does not meet the policy.', {
      details: [{ path: 'password', code: problem }],
    });
  }
  const from = account.passwordHash;
  const replaced = await replacePasswordHash(trx, userId, {
    from,
    to: await hashPassword(password),
  });
  if (!replaced) return 'lost';
  await revokeAllSessions(trx, userId);
  const first = from === null;
  await recordEvent(trx, ctx, {
    kind: 'user.password_reset',
    userId,
    detail: first ? { first: true } : {},
  });
  if (first && account.secondFactor === 'none') {
    return await openSession(trx, deps, ctx, { userId, method: 'password', maySetUp: true });
  }
  const queuedAt = ctx.now.toString();
  await enqueueSecurityNotice(trx, { userId, notice: 'password_changed', queuedAt });
  return null;
}
