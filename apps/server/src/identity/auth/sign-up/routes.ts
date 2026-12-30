import { randomBytes } from 'node:crypto';
import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import { isMailAddress } from '@kronaut/egress/smtp';
import { locales } from '@kronaut/i18n/runtime';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { EMAIL_MAX_LENGTH, normalizeEmail } from '../../../base/config/email-address.ts';
import { HttpError } from '../../../base/http/errors.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../../base/http/request.ts';
import { rpIdOf } from '../../../infrastructure/passkeys/site.ts';
import { recordEvent } from '../events.ts';
import { isInstanceAdmin } from '../instance-admins.ts';
import { setSessionCookie } from '../open-session.ts';
import { type AuthDeps, LOGIN_PASSWORD_MAX_LENGTH } from '../routes.ts';
import { lockAccount } from '../second-factor/account.ts';
import { lookupLogin } from '../store.ts';
import { actAs, IANA_TZ, insertOwner, NAME_MAX_LENGTH, slugify } from './new-owner.ts';
import { replacePassword } from './replace-password.ts';

const NAME_SENT_MAX_LENGTH = 500;
const CONTROL = /\p{Cc}/u;
const SLUG_NAME_LENGTH = 40;
const SLUG_SUFFIX_BYTES = 6;

const offerRoute = defineRoute({
  id: 'auth.sign_up_offer',
  method: 'GET',
  path: '/v1/auth/sign-up',
  auth: 'public',
  action: null,
  response: z.discriminatedUnion('state', [
    z.object({ state: z.literal('closed') }),
    z.object({ state: z.enum(['new', 'no_password', 'ready']), email: z.string() }),
  ]),
  summary: 'What the person at the door can do here',
  description:
    '`email` is the address that Cloudflare Access vouched for on this request. `new`: it has no account and may make one. `no_password`: it has an account that still needs its first password. `ready`: it has an account to sign in to. `closed`: people can not sign up by themselves here, or Access named no person.',
  tags: ['auth'],
});

const signUpRoute = defineRoute({
  id: 'auth.sign_up',
  method: 'POST',
  path: '/v1/auth/sign-up',
  auth: 'public',
  action: null,
  body: z.object({
    email: z.string().max(EMAIL_MAX_LENGTH),
    password: z.string().max(LOGIN_PASSWORD_MAX_LENGTH),
    workspace: z.string().max(NAME_SENT_MAX_LENGTH).optional(),
    timezone: z.string().max(64),
    locale: z.enum(locales),
  }),
  response: z.undefined(),
  status: 204,
  summary: 'Make my own account and workspace',
  description:
    'Makes an account with this password and an empty workspace for the address that Cloudflare Access vouched for, and signs the person in: for 15 minutes that session may set up a passkey or an authenticator app. An account that has no password yet gets this one, and `workspace` is not used. `email` is the address that the page showed; it is only compared. 409 with `address_changed` at `email` when Access vouched for another one by now: ask again. 409 when the account has a password already: sign in instead. 422 at `password` when the password breaks the policy, or at `workspace` when a new account has no valid name for it. A `timezone` that the server does not know becomes UTC. 403 when people can not sign up by themselves here.',
  tags: ['auth'],
});

type Person = z.output<typeof signUpRoute.body>;

function hasAccount(): HttpError {
  return new HttpError('conflict', 'This address already has an account: sign in.');
}

function otherAddress(): HttpError {
  return new HttpError('conflict', 'You are here with another address now.', {
    details: [{ path: 'email', code: 'address_changed' }],
  });
}

// The browser names the zone and the person never chose it, so one that the database doesn't take isn't their mistake.
function timeZoneFrom(value: string): string {
  if (!IANA_TZ.test(value)) return 'UTC';
  try {
    return Temporal.Now.zonedDateTimeISO(value).timeZoneId;
  } catch {
    return 'UTC';
  }
}

function workspaceName(value: string | undefined): string {
  const name = value?.normalize('NFC').trim() ?? '';
  const isValid = name !== '' && [...name].length <= NAME_MAX_LENGTH && !CONTROL.test(name);
  if (isValid) return name;
  throw new HttpError('unprocessable', `A name of 1 to ${NAME_MAX_LENGTH} characters is needed.`, {
    details: [{ path: 'workspace', code: 'name_invalid' }],
  });
}

function vouchedFor(deps: AuthDeps, ctx: RequestContext): string | null {
  if (deps.accessSignUp !== true || ctx.accessEmail === null) return null;
  const email = normalizeEmail(ctx.accessEmail);
  if (!isMailAddress(email)) return null;
  return isInstanceAdmin(deps.instanceAdmins, email) ? null : email;
}

function slugFor(workspace: string): string {
  const suffix = randomBytes(SLUG_SUFFIX_BYTES).toString('hex');
  return [slugify(workspace, SLUG_NAME_LENGTH), suffix].filter((part) => part !== '').join('-');
}

function nameFrom(email: string): string {
  return [...email.slice(0, email.lastIndexOf('@'))].slice(0, NAME_MAX_LENGTH).join('');
}

async function newAccount(
  trx: TenantDb,
  ctx: RequestContext,
  { email, workspace, timezone, locale }: Person,
): Promise<string> {
  const name = workspaceName(workspace);
  const { userId, workspaceId } = await insertOwner(trx, {
    ...{ email, timezone: timeZoneFrom(timezone), locale },
    name: nameFrom(email),
    workspace: name,
    slug: slugFor(name),
  });
  const detail = { workspace_id: workspaceId };
  await recordEvent(trx, ctx, { kind: 'user.signed_up', userId, detail });
  return userId;
}

async function signUpOnce(deps: AuthDeps, ctx: RequestContext, person: Person): Promise<string> {
  const rpId = rpIdOf(deps.publicBaseUrl);
  return await deps.db.withActor({ kind: 'system' }, async (trx) => {
    const existing = await lookupLogin(trx, person.email, rpId);
    const userId = existing?.user_id ?? (await newAccount(trx, ctx, person));
    await actAs(trx, userId);
    const account = await lockAccount(trx, userId, rpId);
    if (account === null || account.passwordHash !== null) throw hasAccount();
    const { password } = person;
    const result = await replacePassword(trx, deps, ctx, {
      account,
      password,
      way: 'sign_up',
    });
    if (result.kind === 'lost' || result.firstSession === null) throw hasAccount();
    return result.firstSession;
  });
}

function isTaken(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  return 'code' in err && err.code === '23505';
}

// Another request can make the same account at that moment. The second look then finds it.
async function signUp(...[deps, ctx, person]: Parameters<typeof signUpOnce>): Promise<string> {
  try {
    return await signUpOnce(deps, ctx, person);
  } catch (err) {
    if (!isTaken(err)) throw err;
    return await signUpOnce(deps, ctx, person);
  }
}

async function offerFor(deps: AuthDeps, email: string) {
  const account = await deps.db.withActor({ kind: 'system' }, (trx) =>
    lookupLogin(trx, email, rpIdOf(deps.publicBaseUrl)),
  );
  if (account === undefined) return { state: 'new' as const, email };
  const state = account.password_hash === null ? ('no_password' as const) : ('ready' as const);
  return { state, email };
}

export function signUpRoutes(deps: AuthDeps): BoundRoute[] {
  return [
    bindRoute(offerRoute, async (_input, ctx) => {
      const email = vouchedFor(deps, ctx);
      return { body: email === null ? { state: 'closed' as const } : await offerFor(deps, email) };
    }),
    bindRoute(
      signUpRoute,
      async ({ body }, ctx) => {
        const email = vouchedFor(deps, ctx);
        if (email === null) throw new HttpError('forbidden', 'Nobody can sign up here.');
        if (normalizeEmail(body.email) !== email) throw otherAddress();
        setSessionCookie(ctx, await signUp(deps, ctx, { ...body, email }));
        return { body: undefined };
      },
      { sameOrigin: true },
    ),
  ];
}
