import { actorSetting, type Database, type TenantDb } from '@kronaut/db';
import { locales } from '@kronaut/i18n/runtime';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { EMAIL_MAX_LENGTH, normalizeEmail } from '../../identity/auth/email.ts';
import { isInstanceAdmin } from '../../identity/auth/instance-admins.ts';
import { issueResetToken, resetLink } from '../../identity/auth/one-time-tokens/reset-token.ts';
import { restoreMark } from '../../identity/auth/one-time-tokens/restore-mark.ts';
import { revokeAllSessions } from '../../identity/auth/revoke-sessions.ts';
import { enqueueSecurityNotice } from '../../infrastructure/jobs/security-notice-jobs.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { CommandError, UsageError } from './errors.ts';

export interface UserCommandDeps {
  readonly db: Database;
  readonly resetKey: Uint8Array;
  readonly publicUrl: URL;
  readonly instanceAdmins: readonly string[];
  readonly now: Temporal.Instant;
  readonly logger: Logger;
}

export interface CreateOwnerInput {
  readonly email: string;
  readonly name: string;
  readonly workspace: string;
  readonly timezone: string;
  readonly slug?: string | undefined;
  readonly locale?: string | undefined;
}

export interface IssuedLink {
  readonly userId: string;
  readonly link: string;
  readonly mailQueued: boolean;
}

export interface CreatedOwner extends IssuedLink {
  readonly workspaceId: string;
}

interface LoginRow {
  readonly user_id: string;
  readonly password_hash: string | null;
  readonly second_factor: 'working' | 'stuck' | 'none';
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const IANA_TZ = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/;
const EMAIL = /^[^\s@]+@[^\s@]+$/;
const NAME_MAX_LENGTH = 120;
const SLUG_MAX_LENGTH = 63;

function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, '');
}

function text(label: string, value: string): string {
  const cleaned = value.trim().normalize('NFC');
  if (cleaned === '') throw new UsageError((m) => m.option_empty({ option: label }));
  if ([...cleaned].length > NAME_MAX_LENGTH) {
    throw new UsageError((m) => m.option_too_long({ option: label, count: NAME_MAX_LENGTH }));
  }
  return cleaned;
}

function email(value: string): string {
  const cleaned = value.trim().normalize('NFC');
  if (cleaned.length > EMAIL_MAX_LENGTH || !EMAIL.test(cleaned)) {
    throw new UsageError((m) => m.email_invalid({}));
  }
  return cleaned;
}

function timezone(value: string): string {
  const fail = new UsageError((m) => m.timezone_invalid({ option: '--timezone' }));
  if (!IANA_TZ.test(value)) throw fail;
  try {
    return Temporal.Now.zonedDateTimeISO(value).timeZoneId;
  } catch {
    throw fail;
  }
}

function slug(value: string | undefined, workspace: string): string {
  const chosen = value ?? slugify(workspace);
  if (!SLUG.test(chosen)) {
    throw new UsageError((m) =>
      value === undefined ? m.slug_underivable({}) : m.slug_invalid({ pattern: SLUG.source }),
    );
  }
  return chosen;
}

function locale(value = 'en'): string {
  if (locales.some((known) => known === value)) return value;
  throw new UsageError((m) =>
    m.locale_invalid({ option: '--locale', locales: locales.join(', ') }),
  );
}

function uniqueViolation(err: unknown, constraint: string): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const pgError = err as { code?: unknown; constraint?: unknown };
  return pgError.code === '23505' && pgError.constraint === constraint;
}

async function actAs(trx: TenantDb, userId: string): Promise<void> {
  await sql`select set_config('app.actor', ${actorSetting({ kind: 'user', id: userId })}, true)`.execute(
    trx,
  );
}

// The worker keeps the list it started with, so an address added since then is caught only here.
async function mailFirstPassword(
  trx: TenantDb,
  { now, instanceAdmins }: UserCommandDeps,
  person: { readonly userId: string; readonly email: string },
): Promise<boolean> {
  if (isInstanceAdmin(instanceAdmins, person.email)) return false;
  await enqueueSecurityNotice(trx, {
    userId: person.userId,
    notice: 'first_password',
    queuedAt: now.toString(),
  });
  return true;
}

interface CreatedOwnerRow {
  readonly userId: string;
  readonly workspaceId: string;
  readonly mailQueued: boolean;
  readonly restored: string;
}

export async function createOwner(
  deps: UserCommandDeps,
  input: CreateOwnerInput,
): Promise<CreatedOwner> {
  const address = email(input.email);
  const name = text('--name', input.name);
  const workspace = text('--workspace', input.workspace);
  const zone = timezone(input.timezone);
  const language = locale(input.locale);
  const workspaceSlug = slug(input.slug, workspace);

  let created: CreatedOwnerRow;
  try {
    created = await deps.db.withActor({ kind: 'system' }, async (trx) => {
      const user = await sql<{ id: string }>`
        select auth_create_user(${address}, ${normalizeEmail(address)}, ${name}, null, ${language}) as id
      `.execute(trx);
      const userId = user.rows[0]?.id;
      if (userId === undefined) throw new Error('auth_create_user returned no id');
      await actAs(trx, userId);
      const provisioned = await sql<{ workspace_id: string }>`
        select workspace_id from provision_organization(${name}, ${workspace}, ${workspaceSlug}, ${zone})
      `.execute(trx);
      const workspaceId = provisioned.rows[0]?.workspace_id;
      if (workspaceId === undefined)
        throw new Error('provision_organization returned no workspace');
      await trx
        .insertInto('security_events')
        .values({
          kind: 'cli.user_created',
          user_id: userId,
          detail: JSON.stringify({ workspace_id: workspaceId }),
        })
        .execute();
      const mailQueued = await mailFirstPassword(trx, deps, { userId, email: address });
      return { userId, workspaceId, mailQueued, restored: await restoreMark(trx) };
    });
  } catch (err) {
    if (uniqueViolation(err, 'users_email_normalized_key')) {
      throw new CommandError((m) => m.user_email_taken({}));
    }
    if (uniqueViolation(err, 'workspaces_slug_key')) {
      throw new CommandError((m) => m.workspace_slug_taken({}));
    }
    throw err;
  }

  const { restored, mailQueued, ...ids } = created;
  deps.logger.info(ids, 'owner created');
  const token = issueResetToken(deps.resetKey, {
    userId: ids.userId,
    passwordHash: null,
    restored,
    now: deps.now,
  });
  return { ...ids, mailQueued, link: resetLink(deps.publicUrl, token) };
}

export async function findAccount(
  db: Database,
  rawEmail: string,
  rpId: string,
): Promise<LoginRow | undefined> {
  return await db.withActor({ kind: 'system' }, async (trx) => {
    const result = await sql<LoginRow>`
      select user_id, password_hash, second_factor
        from auth_login_lookup(${normalizeEmail(rawEmail)}, ${rpId})
    `.execute(trx);
    return result.rows[0];
  });
}

export async function resetPassword(deps: UserCommandDeps, rawEmail: string): Promise<IssuedLink> {
  const account = await findAccount(deps.db, rawEmail, rpIdOf(deps.publicUrl));
  if (account === undefined) throw new CommandError((m) => m.user_not_found({}));

  const userId = account.user_id;
  const { revoked, restored, mailQueued } = await deps.db.withActor(
    { kind: 'user', id: userId },
    async (trx) => {
      const count = await revokeAllSessions(trx, userId);
      await trx
        .insertInto('security_events')
        .values({ kind: 'cli.password_reset_issued', user_id: userId, detail: '{}' })
        .execute();
      const queued =
        account.password_hash === null &&
        (await mailFirstPassword(trx, deps, { userId, email: normalizeEmail(rawEmail) }));
      return { revoked: count, restored: await restoreMark(trx), mailQueued: queued };
    },
  );

  deps.logger.info({ userId, revokedSessions: revoked }, 'password reset link issued');
  const token = issueResetToken(deps.resetKey, {
    userId,
    passwordHash: account.password_hash,
    restored,
    now: deps.now,
  });
  return { userId, mailQueued, link: resetLink(deps.publicUrl, token) };
}
