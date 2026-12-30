import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { SessionInfo } from '../../../base/http/request.ts';
import { countPasskeys } from '../passkeys/passkey-store.ts';
import { readSetupRight } from '../session.ts';
import { readAppState, secondFactorOf } from './account.ts';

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
  { now, rpId }: { readonly now: Temporal.Instant; readonly rpId: string },
): Promise<FactorState> {
  const totp = await readAppState(trx, userId);
  const passkeys = await countPasskeys(trx, userId, rpId);
  const state = secondFactorOf(totp, passkeys);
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
