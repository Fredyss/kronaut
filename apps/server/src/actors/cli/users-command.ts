import { parseArgs } from 'node:util';
import { Temporal } from 'temporal-polyfill';
import { parseInstanceAdmins } from '../../base/config/config.ts';
import { envValue, parseBaseUrl, parseSecret, requireEnv } from '../../base/config/env.ts';
import { type KeyPurpose, purposeKey } from '../../base/crypto/crypto.ts';
import { rpIdOf } from '../../infrastructure/passkeys/site.ts';
import { messages, noArgs, stderrLogger, withDatabase } from './context.ts';
import { UsageError } from './errors.ts';
import {
  clearSecondFactor,
  missingSecondFactor,
  type SecondFactorDeps,
  secondFactorLink,
} from './second-factor.ts';
import { createOwner, resetPassword, type UserCommandDeps } from './users.ts';

function publicUrlFromEnv(): URL {
  return parseBaseUrl('KRONAUT_PUBLIC_URL', requireEnv(process.env, 'KRONAUT_PUBLIC_URL'));
}

function instanceAdminsFromEnv(): readonly string[] {
  return parseInstanceAdmins(envValue(process.env, 'KRONAUT_INSTANCE_ADMINS'));
}

function keyFromEnv(purpose: KeyPurpose): Uint8Array {
  const secret = parseSecret('KRONAUT_SECRET', requireEnv(process.env, 'KRONAUT_SECRET'));
  const key = purposeKey(secret, purpose);
  secret.fill(0);
  return key;
}

async function withUserDeps<T>(fn: (deps: UserCommandDeps) => Promise<T>): Promise<T> {
  const publicUrl = publicUrlFromEnv();
  const instanceAdmins = instanceAdminsFromEnv();
  const resetKey = keyFromEnv('reset-token/v1');
  return await withDatabase('KRONAUT_DATABASE_URL', (db) =>
    fn({
      db,
      resetKey,
      publicUrl,
      instanceAdmins,
      now: Temporal.Now.instant(),
      logger: stderrLogger,
    }),
  );
}

async function createCommand(rest: string[]): Promise<void> {
  const { values } = parseArgs({
    args: rest,
    strict: true,
    allowPositionals: false,
    options: {
      owner: { type: 'boolean' },
      email: { type: 'string' },
      name: { type: 'string' },
      workspace: { type: 'string' },
      timezone: { type: 'string' },
      slug: { type: 'string' },
      locale: { type: 'string' },
    },
  });
  if (values.owner !== true) throw new UsageError((m) => m.option_required({ option: '--owner' }));
  const { email, name, workspace, timezone, slug, locale } = values;
  if (email === undefined || name === undefined || workspace === undefined) {
    throw new UsageError((m) => m.owner_options_required({}));
  }
  if (timezone === undefined)
    throw new UsageError((m) => m.option_required({ option: '--timezone' }));
  const created = await withUserDeps((deps) =>
    createOwner(deps, { email, name, workspace, timezone, slug, locale }),
  );
  process.stdout.write(`${created.link}\n`);
  if (created.mailQueued) process.stderr.write(`${messages.first_password_mail({})}\n`);
}

function oneEmail(rest: string[]): string {
  const { positionals } = parseArgs({
    args: rest,
    strict: true,
    allowPositionals: true,
    options: {},
  });
  const [email, ...extra] = positionals;
  if (email === undefined || extra.length > 0)
    throw new UsageError((m) => m.expected_one_email({}));
  return email;
}

async function resetPasswordCommand(rest: string[]): Promise<void> {
  const email = oneEmail(rest);
  const issued = await withUserDeps((deps) => resetPassword(deps, email));
  process.stdout.write(`${issued.link}\n`);
  if (issued.mailQueued) process.stderr.write(`${messages.first_password_mail({})}\n`);
}

function withBothRoles<T>(fn: (deps: SecondFactorDeps) => Promise<T>): Promise<T> {
  return withDatabase('KRONAUT_DATABASE_URL', (db) =>
    withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (operator) => fn({ db, operator })),
  );
}

function linkIssue() {
  return {
    setupLinkKey: keyFromEnv('setup-link/v1'),
    publicUrl: publicUrlFromEnv(),
    now: Temporal.Now.instant(),
    logger: stderrLogger,
  };
}

async function secondFactorLinkCommand(rest: string[]): Promise<void> {
  const email = oneEmail(rest);
  const issue = linkIssue();
  const link = await withDatabase('KRONAUT_DATABASE_URL', (db) =>
    secondFactorLink({ ...issue, db }, email),
  );
  process.stdout.write(`${link}\n`);
}

async function clearSecondFactorCommand(rest: string[]): Promise<void> {
  const email = oneEmail(rest);
  const issue = linkIssue();
  const { mailQueued, link } = await withBothRoles((deps) =>
    clearSecondFactor({ ...deps, ...issue }, email),
  );
  process.stdout.write(`${messages.factor_cleared({})}\n`);
  if (link === null) process.stderr.write(`${messages.factor_link_failed({})}\n`);
  else process.stdout.write(`${messages.factor_link_hint({})}\n${link}\n`);
  if (!mailQueued) process.stderr.write(`${messages.factor_mail_failed({})}\n`);
}

async function secondFactorMissingCommand(rest: string[]): Promise<void> {
  noArgs(rest);
  const publicUrl = publicUrlFromEnv();
  const instanceAdmins = instanceAdminsFromEnv();
  const { emails, withoutAccount } = await withBothRoles((deps) =>
    missingSecondFactor(deps, { rpId: rpIdOf(publicUrl), instanceAdmins }),
  );
  for (const email of emails) process.stdout.write(`${email}\n`);
  for (const email of withoutAccount) {
    process.stderr.write(`${messages.admin_without_account({ email })}\n`);
  }
}

export async function userCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  switch (sub) {
    case 'create':
      return await createCommand(rest);
    case 'reset-password':
      return await resetPasswordCommand(rest);
    case 'second-factor-link':
      return await secondFactorLinkCommand(rest);
    case 'clear-second-factor':
      return await clearSecondFactorCommand(rest);
    case 'second-factor-missing':
      return await secondFactorMissingCommand(rest);
    default:
      throw new UsageError((m) => m.unknown_user_command({}));
  }
}
