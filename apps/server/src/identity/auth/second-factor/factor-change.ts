import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import type { RequestContext, SessionInfo } from '../../../base/http/request.ts';
import {
  enqueueSecurityNotice,
  type SecurityNotice,
} from '../../../infrastructure/jobs/security-notice-jobs.ts';
import { recordEvent } from '../events.ts';
import { isInstanceAdmin } from '../instance-admins.ts';
import { readUser } from '../profile.ts';
import { type RenewedSession, renewSession } from '../renew-session.ts';
import type { AuthDeps } from '../routes.ts';
import { readClosedWorkspaces, readUserWorkspaces } from '../store.ts';
import type { LockedAccount } from './account.ts';
import { deleteRecoveryCodes, endSetupRight, replaceRecoveryCodes } from './factor-store.ts';
import type { Ground } from './setup-ground.ts';
import { needsSecondFactor } from './state.ts';

const ADDED = {
  app_added: { event: 'user.second_factor_added', factor: 'totp' },
  app_replaced: { event: 'user.second_factor_replaced', factor: 'totp' },
  passkey_added: { event: 'user.second_factor_added', factor: 'passkey' },
} as const;

type Change = keyof typeof ADDED;

// For the first factor the mail says that the password alone opens nothing any more, and to keep the codes.
function addedNotice(change: Change, further: boolean): SecurityNotice {
  if (change === 'app_replaced') return 'second_factor_replaced';
  if (further) return change;
  return change === 'app_added' ? 'second_factor_added' : 'first_passkey_added';
}

// The mail says whether the password alone opens the account now.
const REMOVED = {
  totp: { last: 'second_factor_removed', other: 'app_removed' },
  passkey: { last: 'last_passkey_removed', other: 'passkey_removed' },
} as const;

export interface Added {
  readonly recoveryCodes: string[] | null;
  readonly renewed: RenewedSession | null;
}

// After the new factor is stored. One beside another takes nothing from anyone: the codes and the other sessions stay.
export async function settleAdded(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  {
    account,
    session,
    ground,
    change,
  }: {
    readonly account: LockedAccount;
    readonly session: SessionInfo;
    readonly ground: Ground;
    readonly change: Change;
  },
): Promise<Added> {
  const { userId, sessionId } = session;
  const { event, factor } = ADDED[change];
  const isFirst = account.secondFactor === 'none';
  const further = !isFirst && change !== 'app_replaced';
  const recoveryCodes = further ? null : await replaceRecoveryCodes(trx, deps, userId);
  await endSetupRight(trx, ctx, sessionId, {
    proven: isFirst || ground === 'proof' ? factor : null,
  });
  const detail = further ? { factor, further } : { factor };
  await recordEvent(trx, ctx, { kind: event, userId, detail });
  const notice = addedNotice(change, further);
  await enqueueSecurityNotice(trx, { userId, notice, queuedAt: ctx.now.toString() });
  const renewed = further ? null : await renewSession(trx, deps.keys.session, session);
  return { recoveryCodes, renewed };
}

export const RemovedSchema = z.object({ recoveryCodes: z.array(z.string()).nullable() });

interface Removed {
  readonly recoveryCodes: string[] | null;
  readonly renewed: RenewedSession;
}

async function mustHaveOne(trx: TenantDb, deps: AuthDeps, userId: string): Promise<boolean> {
  const user = await readUser(trx, userId);
  return needsSecondFactor({
    workspaces: await readUserWorkspaces(trx, userId),
    closed: await readClosedWorkspaces(trx, userId),
    instanceAdmin: isInstanceAdmin(deps.instanceAdmins, user?.email ?? null),
  });
}

// `left` is the second factor without the one that goes. Null when this person has to keep a working one: then nothing
// has changed, and the caller must let the transaction commit, because the proof is used up.
export async function removeFactor(
  trx: TenantDb,
  ctx: RequestContext,
  deps: AuthDeps,
  {
    session,
    factor,
    left,
    remove,
  }: {
    readonly session: SessionInfo;
    readonly factor: keyof typeof REMOVED;
    readonly left: LockedAccount['secondFactor'];
    readonly remove: () => Promise<void>;
  },
): Promise<Removed | null> {
  const { userId, sessionId } = session;
  if (left !== 'working' && (await mustHaveOne(trx, deps, userId))) return null;
  await remove();
  const recoveryCodes = left === 'none' ? null : await replaceRecoveryCodes(trx, deps, userId);
  if (left === 'none') await deleteRecoveryCodes(trx, deps, userId);
  await endSetupRight(trx, ctx, sessionId, { proven: null });
  await recordEvent(trx, ctx, { kind: 'user.second_factor_removed', userId, detail: { factor } });
  const queuedAt = ctx.now.toString();
  const notice = REMOVED[factor][left === 'none' ? 'last' : 'other'];
  await enqueueSecurityNotice(trx, { userId, notice, queuedAt });
  return { recoveryCodes, renewed: await renewSession(trx, deps.keys.session, session) };
}

export function mustKeepIt(): HttpError {
  return new HttpError('unprocessable', 'This person must have a second factor.', {
    details: [{ path: 'body', code: 'second_factor_needed' }],
  });
}
