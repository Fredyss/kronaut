import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { CommandError } from './errors.ts';
import { findAccount } from './users.ts';

export interface SecondFactorDeps {
  readonly db: Database;
  readonly operator: Database;
}

export interface ClearDeps extends SecondFactorDeps {
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export interface MissingSecondFactor {
  readonly emails: readonly string[];
  readonly withoutAccount: readonly string[];
}

async function clearInDatabase(operator: Database, userId: string): Promise<boolean> {
  return await operator.withActor({ kind: 'cli' }, async (trx) => {
    const result = await sql<{ cleared: boolean }>`
      select second_factor_clear(${userId}::uuid) as cleared
    `.execute(trx);
    return result.rows[0]?.cleared === true;
  });
}

export async function clearSecondFactor(
  deps: ClearDeps,
  email: string,
): Promise<{ readonly userId: string; readonly mailQueued: boolean }> {
  const account = await findAccount(deps.db, email);
  if (account === undefined) throw new CommandError((m) => m.user_not_found({}));
  const userId = account.user_id;
  if (!(await clearInDatabase(deps.operator, userId))) {
    throw new CommandError((m) => m.factor_guessed({}));
  }
  deps.logger.info({ userId }, 'second factor cleared');
  const queuedAt = deps.now.toString();
  try {
    await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
      enqueueSecurityNotice(trx, { userId, notice: 'second_factor_cleared', queuedAt }),
    );
    return { userId, mailQueued: true };
  } catch (err) {
    deps.logger.warn({ err, userId }, 'second factor notice not queued');
    return { userId, mailQueued: false };
  }
}

export async function missingSecondFactor(
  { db, operator }: SecondFactorDeps,
  { rpId, instanceAdmins }: { readonly rpId: string; readonly instanceAdmins: readonly string[] },
): Promise<MissingSecondFactor> {
  const members = await operator.withActor({ kind: 'cli' }, async (trx) => {
    const result = await sql<{ user_id: string; email: string }>`
      select user_id, email from second_factor_missing(${rpId})
    `.execute(trx);
    return result.rows;
  });
  const missing = new Map(members.map((member) => [member.user_id, member.email]));
  const withoutAccount: string[] = [];
  for (const email of new Set(instanceAdmins)) {
    const account = await findAccount(db, email);
    if (account === undefined) withoutAccount.push(email);
    else if (!account.totp_enabled && !missing.has(account.user_id)) {
      missing.set(account.user_id, email);
    }
  }
  return { emails: [...missing.values()], withoutAccount };
}
