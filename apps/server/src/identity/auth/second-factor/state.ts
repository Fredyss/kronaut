import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { SessionInfo } from '../../../base/http/request.ts';
import { readSetupRight } from '../session.ts';
import { readFactors } from './account.ts';

export const SecondFactorSchema = z.object({
  state: z.enum(['working', 'stuck', 'none']),
  totp: z.enum(['on', 'off', 'none']),
  passkeys: z.object({ counting: z.int(), stale: z.int() }),
  recoveryCodesLeft: z.int(),
  needed: z.boolean(),
  setupUntil: z.iso.datetime().nullable(),
});

type FactorState = Omit<z.output<typeof SecondFactorSchema>, 'needed'>;

interface Access {
  readonly role: string;
  readonly can_approve: boolean;
}

const EDITING_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);

interface Standing {
  readonly workspaces: readonly Access[];
  readonly closed: readonly unknown[];
  readonly instanceAdmin: boolean;
}

// An owner can open a closed workspace again, so it counts like an open one.
export function needsSecondFactor({ workspaces, closed, instanceAdmin }: Standing): boolean {
  if (instanceAdmin || closed.length > 0) return true;
  return workspaces.some((at) => EDITING_ROLES.has(at.role) || at.can_approve);
}

// A session that a recovery code opened may only replace an app; one that a setup link opened may only add one.
export async function setupRightUntil(
  trx: TenantDb,
  sessionId: string,
  { hasFactor, now }: { readonly hasFactor: boolean; readonly now: Temporal.Instant },
): Promise<Date | null> {
  const right = await readSetupRight(trx, sessionId);
  if (right === undefined || right.enrol_until === null) return null;
  if (hasFactor !== (right.opened_with === 'recovery_code')) return null;
  const until = Temporal.Instant.fromEpochMilliseconds(right.enrol_until.getTime());
  return Temporal.Instant.compare(until, now) > 0 ? right.enrol_until : null;
}

export async function readFactorState(
  trx: TenantDb,
  { userId, sessionId }: SessionInfo,
  { now, rpId }: { readonly now: Temporal.Instant; readonly rpId: string },
): Promise<FactorState> {
  const { app: totp, passkeys, secondFactor: state } = await readFactors(trx, userId, rpId);
  const hasFactor = state !== 'none';
  const until = await setupRightUntil(trx, sessionId, { hasFactor, now });
  const setupUntil = until?.toISOString() ?? null;
  const factors = { state, totp, passkeys, setupUntil };
  if (!hasFactor) return { ...factors, recoveryCodesLeft: 0 };
  const { left } = await trx
    .selectFrom('user_recovery_codes')
    .select((eb) => eb.fn.countAll<string>().as('left'))
    .where('user_id', '=', userId)
    .where('used_at', 'is', null)
    .executeTakeFirstOrThrow();
  return { ...factors, recoveryCodesLeft: Number(left) };
}
