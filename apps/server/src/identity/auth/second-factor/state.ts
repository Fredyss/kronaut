import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { SessionInfo } from '../../../base/http/request.ts';
import { readSetupRight } from '../session.ts';

export const SecondFactorSchema = z.object({
  totp: z.enum(['on', 'off', 'none']),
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

export function needsSecondFactor(access: readonly Access[], instanceAdmin: boolean): boolean {
  return instanceAdmin || access.some((at) => EDITING_ROLES.has(at.role) || at.can_approve);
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
  now: Temporal.Instant,
): Promise<FactorState> {
  const user = await trx
    .selectFrom('users')
    .select(['totp_kek_version', 'totp_off_at'])
    .where('id', '=', userId)
    .executeTakeFirst();
  const hasFactor = user !== undefined && user.totp_kek_version !== null;
  const until = await setupRightUntil(trx, sessionId, { hasFactor, now });
  const setupUntil = until?.toISOString() ?? null;
  if (!hasFactor) return { totp: 'none', recoveryCodesLeft: 0, setupUntil };
  const { left } = await trx
    .selectFrom('user_recovery_codes')
    .select((eb) => eb.fn.countAll<string>().as('left'))
    .where('user_id', '=', userId)
    .where('used_at', 'is', null)
    .executeTakeFirstOrThrow();
  const totp = user.totp_off_at === null ? 'on' : 'off';
  return { totp, recoveryCodesLeft: Number(left), setupUntil };
}
