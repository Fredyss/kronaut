import { parseArgs } from 'node:util';
import { Temporal } from 'temporal-polyfill';
import { parseInstanceAdmins } from '../../base/config/config.ts';
import { envValue, parseBaseUrl, parseSecret, requireEnv } from '../../base/config/env.ts';
import { purposeKey } from '../../base/crypto/crypto.ts';
import { messages, noArgs, stderrLogger, withDatabase } from './context.ts';
import { UsageError } from './errors.ts';
import { clearSecondFactor, missingSecondFactor, type SecondFactorDeps } from './second-factor.ts';
import { createOwner, resetPassword, type UserCommandDeps } from './users.ts';

async function withUserDeps<T>(fn: (deps: UserCommandDeps) => Promise<T>): Promise<T> {
  const env = process.env;
  const publicUrl = parseBaseUrl('KRONAUT_PUBLIC_URL', requireEnv(env, 'KRONAUT_PUBLIC_URL'));
  const secret = parseSecret('KRONAUT_SECRET', requireEnv(env, 'KRONAUT_SECRET'));
  const resetKey = purposeKey(secret, 'reset-token/v1');
  secret.fill(0);
  return await withDatabase('KRONAUT_DATABASE_URL', (db) =>
    fn({ db, resetKey, publicUrl, now: Temporal.Now.instant(), logger: stderrLogger }),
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
    },
  });
  if (values.owner !== true) throw new UsageError((m) => m.option_required({ option: '--owner' }));
  const { email, name, workspace, timezone } = values;
  if (email === undefined || name === undefined || workspace === undefined) {
    throw new UsageError((m) => m.owner_options_required({}));
  }
  if (timezone === undefined)
    throw new UsageError((m) => m.option_required({ option: '--timezone' }));
  const created = await withUserDeps((deps) =>
    createOwner(deps, { email, name, workspace, timezone, slug: values.slug }),
  );
  process.stdout.write(`${created.link}\n`);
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
}

function withBothRoles<T>(fn: (deps: SecondFactorDeps) => Promise<T>): Promise<T> {
  return withDatabase('KRONAUT_DATABASE_URL', (db) =>
    withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (operator) => fn({ db, operator })),
  );
}

async function clearSecondFactorCommand(rest: string[]): Promise<void> {
  const email = oneEmail(rest);
  const { mailQueued } = await withBothRoles((deps) =>
    clearSecondFactor({ ...deps, now: Temporal.Now.instant(), logger: stderrLogger }, email),
  );
  process.stdout.write(`${messages.factor_cleared({})}\n`);
  if (!mailQueued) process.stderr.write(`${messages.factor_mail_failed({})}\n`);
}

async function secondFactorMissingCommand(rest: string[]): Promise<void> {
  noArgs(rest);
  const env = process.env;
  const publicUrl = parseBaseUrl('KRONAUT_PUBLIC_URL', requireEnv(env, 'KRONAUT_PUBLIC_URL'));
  const instanceAdmins = parseInstanceAdmins(envValue(env, 'KRONAUT_INSTANCE_ADMINS'));
  const { emails, withoutAccount } = await withBothRoles((deps) =>
    missingSecondFactor(deps, { rpId: publicUrl.hostname, instanceAdmins }),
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
    case 'clear-second-factor':
      return await clearSecondFactorCommand(rest);
    case 'second-factor-missing':
      return await secondFactorMissingCommand(rest);
    default:
      throw new UsageError((m) => m.unknown_user_command({}));
  }
}
