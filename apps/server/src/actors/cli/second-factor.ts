import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { type PrintedLink, printSetupLink } from '../../identity/auth/second-factor/setup-link.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { CommandError } from './errors.ts';
import { findAccount } from './users.ts';

export interface SecondFactorDeps {
  readonly db: Database;
  readonly operator: Database;
}

export interface LinkDeps {
  readonly db: Database;
  readonly setupLinkKey: Uint8Array;
  readonly publicUrl: URL;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export type ClearDeps = SecondFactorDeps & LinkDeps;

export interface Cleared {
  readonly userId: string;
  readonly mailQueued: boolean;
  readonly link: string | null;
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

async function linkFor(deps: LinkDeps, userId: string): Promise<PrintedLink> {
  const { setupLinkKey, now, publicUrl } = deps;
  const printed = await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
    printSetupLink(trx, setupLinkKey, { userId, now, publicUrl }),
  );
  if (printed.kind === 'link') deps.logger.info({ userId }, 'setup link issued');
  return printed;
}

export async function secondFactorLink(deps: LinkDeps, email: string): Promise<string> {
  const account = await findAccount(deps.db, email, rpIdOf(deps.publicUrl));
  if (account === undefined) throw new CommandError((m) => m.user_not_found({}));
  const printed = await linkFor(deps, account.user_id);
  if (printed.kind === 'link') return printed.link;
  throw new CommandError((m) => {
    if (printed.kind === 'has_factor') return m.setup_link_has_factor({});
    return printed.kind === 'no_password' ? m.setup_link_no_password({}) : m.user_not_found({});
  });
}

async function queueNotice(deps: ClearDeps, userId: string): Promise<boolean> {
  const queuedAt = deps.now.toString();
  try {
    await deps.db.withActor({ kind: 'user', id: userId }, (trx) =>
      enqueueSecurityNotice(trx, { userId, notice: 'second_factor_cleared', queuedAt }),
    );
    return true;
  } catch (err) {
    deps.logger.warn({ err, userId }, 'second factor notice not queued');
    return false;
  }
}

async function linkAfterClear(deps: ClearDeps, userId: string): Promise<string | null> {
  try {
    const printed = await linkFor(deps, userId);
    return printed.kind === 'link' ? printed.link : null;
  } catch (err) {
    deps.logger.warn({ err, userId }, 'setup link not issued');
    return null;
  }
}

export async function clearSecondFactor(deps: ClearDeps, email: string): Promise<Cleared> {
  const account = await findAccount(deps.db, email, rpIdOf(deps.publicUrl));
  if (account === undefined) throw new CommandError((m) => m.user_not_found({}));
  const userId = account.user_id;
  if (!(await clearInDatabase(deps.operator, userId))) {
    throw new CommandError((m) => m.factor_guessed({}));
  }
  deps.logger.info({ userId }, 'second factor cleared');
  const mailQueued = await queueNotice(deps, userId);
  return { userId, mailQueued, link: await linkAfterClear(deps, userId) };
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
    const account = await findAccount(db, email, rpId);
    if (account === undefined) withoutAccount.push(email);
    else if (account.second_factor !== 'working' && !missing.has(account.user_id)) {
      missing.set(account.user_id, email);
    }
  }
  return { emails: [...missing.values()], withoutAccount };
}
