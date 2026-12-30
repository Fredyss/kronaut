import { randomBytes } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHttpApp, deriveHttpKeys, type HttpDeps } from '../../base/http/pipeline/kernel.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { authenticate } from './authenticate.ts';
import { issueResetToken } from './one-time-tokens/reset-token.ts';
import { hashPassword } from './password.ts';
import { type AuthDeps, authRoutes } from './routes.ts';
import { SESSION_COOKIE } from './session.ts';
import { guardSession } from './session-guard.ts';
import { signInRoutes } from './sign-in.ts';
import { NEVER_RESTORED } from './testing.ts';

const SYSTEM: Actor = { kind: 'system' };
const NOW = Temporal.Now.instant();
const BASE = 'https://kronaut.example.test';
const EMAIL = 'self@example.test';
const PASSWORD = 'correct horse battery';

let test: TestDatabase;
let db: Database;
let root: Database;
let app: Hono;
let deps: HttpDeps & AuthDeps;
let resetKey: Uint8Array;
let userId: string;
let workspaceId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  root = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, root);
  const hash = await hashPassword(PASSWORD);
  userId = await db.withActor(SYSTEM, async (trx) => {
    const result = await sql<{ id: string }>`
      select auth_create_user(${EMAIL}, ${EMAIL}, 'Self', ${hash}, 'en') as id
    `.execute(trx);
    return result.rows[0]?.id ?? '';
  });
  workspaceId = await db.withActor({ kind: 'user', id: userId }, async (trx) => {
    const result = await sql<{ workspace_id: string }>`
      select workspace_id
        from provision_organization('Org Self', 'Workspace Self', 'ws-self', 'Europe/Bratislava')
    `.execute(trx);
    return result.rows[0]?.workspace_id ?? '';
  });
  deps = {
    db,
    keys: deriveHttpKeys(randomBytes(32)),
    logger: pino({ level: 'silent' }),
    clock: () => NOW,
    publicBaseUrl: BASE,
    readiness: async () => true,
    authenticate,
    guardSession,
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    mailer: null,
  };
  resetKey = deps.keys.reset;
  app = createHttpApp(deps, [...authRoutes(deps), ...signInRoutes(deps)]);
});

afterAll(async () => {
  await Promise.all([db?.destroy(), root?.destroy()]);
  await test?.stop();
});

function sessionCookie(response: Response): string {
  const header = response.headers.getSetCookie().find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (header === undefined) throw new Error('no session cookie');
  return header.split(';')[0] ?? '';
}

async function login(password = PASSWORD, email = ` ${EMAIL.toUpperCase()} `): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

describe('session self routes', () => {
  it('signs in, reads the account and signs out', async () => {
    const signedIn = await login();
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toEqual({
      status: 'signed_in',
      userId: encodePublicId('user', userId),
    });
    const cookie = sessionCookie(signedIn);

    const me = await app.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({
      user: { id: encodePublicId('user', userId), displayName: 'Self', email: EMAIL, locale: 'en' },
      instanceAdmin: false,
      instanceAdminsConfigured: false,
      accessReviewDue: false,
      secondFactor: {
        ...{ state: 'none', totp: 'none', passkeys: { counting: 0, stale: 0 } },
        ...{ recoveryCodesLeft: 0, needed: true, setupUntil: null },
      },
      sourceUrl: 'https://github.com/Fredyss/kronaut',
      workspaces: [
        {
          id: encodePublicId('workspace', workspaceId),
          name: 'Workspace Self',
          role: 'owner',
          canApprove: true,
        },
      ],
      closedWorkspaces: [],
    });
    await db.withTenant(workspaceId, SYSTEM, (trx) =>
      trx
        .updateTable('memberships')
        .set({ can_approve: false })
        .where('user_id', '=', userId)
        .execute(),
    );
    const notApprover = await app.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect(await notApprover.json()).toMatchObject({ workspaces: [{ canApprove: false }] });

    const crossSite = await app.request(`${BASE}/v1/auth/logout`, {
      method: 'POST',
      headers: { cookie, origin: 'https://evil.example.test' },
    });
    expect(crossSite.status).toBe(403);

    const out = await app.request(`${BASE}/v1/auth/logout`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });
    expect(out.status).toBe(204);
    expect(out.headers.getSetCookie().some((c) => c.includes('Max-Age=0'))).toBe(true);

    const after = await app.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect(after.status).toBe(401);
  });

  it('rejects a wrong password and a bearer token on self routes', async () => {
    expect((await login('wrong password here')).status).toBe(401);
    const bearer = await app.request(`${BASE}/v1/me`, {
      headers: { authorization: 'Bearer kr_not_a_session' },
    });
    expect(bearer.status).toBe(401);
  });
});

describe('instance admins configured flag', () => {
  async function readMe(instanceAdmins: readonly string[], cookie: string) {
    const other = createHttpApp(
      { ...deps, instanceAdmins },
      authRoutes({ ...deps, instanceAdmins }),
    );
    const response = await other.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect(response.status).toBe(200);
    return (await response.json()) as Record<string, unknown>;
  }

  it('reports whether the instance admin list has any entry, for listed and unlisted users', async () => {
    const cookie = sessionCookie(await login());
    const base = await app.request(`${BASE}/v1/me`, { headers: { cookie } });
    const { instanceAdmin, instanceAdminsConfigured, ...rest } = (await base.json()) as Record<
      string,
      unknown
    >;
    expect({ instanceAdmin, instanceAdminsConfigured }).toEqual({
      instanceAdmin: false,
      instanceAdminsConfigured: false,
    });

    expect(await readMe([], cookie)).toEqual({
      ...rest,
      instanceAdmin: false,
      instanceAdminsConfigured: false,
    });
    expect(await readMe([EMAIL], cookie)).toEqual({
      ...rest,
      instanceAdmin: true,
      instanceAdminsConfigured: true,
    });
    expect(await readMe(['other@example.test'], cookie)).toEqual({
      ...rest,
      instanceAdmin: false,
      instanceAdminsConfigured: true,
    });
  });
});

const RESET_REJECTED = { code: 'invalid_request', message: 'The link is invalid or has expired.' };
const NEW_PASSWORD = 'a fresh password here';

async function createResetUser(label: string): Promise<{ id: string; hash: string }> {
  const hash = await hashPassword(PASSWORD);
  const id = await db.withActor(SYSTEM, async (trx) => {
    const email = `${label}@example.test`;
    const result = await sql<{ id: string }>`
      select auth_create_user(${email}, ${email}, ${label}, ${hash}, 'en') as id
    `.execute(trx);
    return result.rows[0]?.id ?? '';
  });
  return { id, hash };
}

async function postReset(token: string, password = NEW_PASSWORD): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, password }),
  });
}

function loginFailures(userId: string | null) {
  return root.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('security_events')
      .select('detail')
      .where('kind', '=', 'auth.login_failed')
      .where('user_id', userId === null ? 'is' : '=', userId)
      .execute(),
  );
}

function passwordHashOf(id: string) {
  return root.withActor(SYSTEM, async (trx) => {
    const { password_hash } = await trx
      .selectFrom('users')
      .select('password_hash')
      .where('id', '=', id)
      .executeTakeFirstOrThrow();
    return password_hash;
  });
}

function erase(trx: TenantDb, id: string) {
  return trx
    .updateTable('users')
    .set({ email: null, email_normalized: null, erased_at: sql`now()` })
    .where('id', '=', id)
    .execute();
}

async function rejection(response: Response): Promise<unknown> {
  expect(response.status).toBe(400);
  const { error } = (await response.json()) as { error: Record<string, unknown> };
  return { code: error.code, message: error.message };
}

describe('signing in', () => {
  it('refuses an unknown email like a wrong password', async () => {
    const response = await login(PASSWORD, 'nobody@example.test');
    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      error: { code: 'unauthenticated', message: 'The email or password is incorrect.' },
    });
    expect(await loginFailures(null)).toEqual([{ detail: { reason: 'invalid_credentials' } }]);
  });
});

describe('password reset link', () => {
  it('signs out every session of the account', async () => {
    const user = await createResetUser('signed-in');
    const cookie = sessionCookie(await login(PASSWORD, 'signed-in@example.test'));
    const me = () => app.request(`${BASE}/v1/me`, { headers: { cookie } });
    expect((await me()).status).toBe(200);
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    expect((await postReset(token)).status).toBe(200);
    expect((await me()).status).toBe(401);
  });

  it('works only once', async () => {
    const user = await createResetUser('once');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    expect((await postReset(token)).status).toBe(200);
    expect(await rejection(await postReset(token, 'yet another password'))).toEqual(RESET_REJECTED);
  });

  it('dies when a later link changes the password', async () => {
    const user = await createResetUser('older');
    const first = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW.subtract({ minutes: 2 }),
    });
    const second = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW.subtract({ minutes: 1 }),
    });
    expect(first).not.toBe(second);
    expect((await postReset(second)).status).toBe(200);
    expect(await rejection(await postReset(first, 'yet another password'))).toEqual(RESET_REJECTED);
  });

  it('rejects an expired link with the same body', async () => {
    const user = await createResetUser('expired');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW.subtract({ minutes: 16 }),
    });
    expect(await rejection(await postReset(token))).toEqual(RESET_REJECTED);
  });

  it('keeps the link usable after a weak password is refused', async () => {
    const user = await createResetUser('weak');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    const weak = await postReset(token, 'short');
    expect(weak.status).toBe(422);
    const body = (await weak.json()) as { error: { code: string; details: unknown } };
    expect(body.error.code).toBe('unprocessable');
    expect(body.error.details).toEqual([{ path: 'password', code: 'too_short' }]);
    expect((await postReset(token)).status).toBe(200);
  });

  it('refuses the password the account already has, and keeps the link usable', async () => {
    const user = await createResetUser('same');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    const same = await postReset(token, PASSWORD);
    expect(same.status).toBe(422);
    const body = (await same.json()) as { error: { details: unknown } };
    expect(body.error.details).toEqual([{ path: 'password', code: 'unchanged' }]);
    expect((await postReset(token)).status).toBe(200);
  });

  it('rejects a link for an erased account', async () => {
    const user = await createResetUser('erased');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    await root.withActor(SYSTEM, (trx) => erase(trx, user.id));
    expect(await rejection(await postReset(token))).toEqual(RESET_REJECTED);
  });

  it('rejects a link for an erased account before it checks the password', async () => {
    const user = await createResetUser('erased-weak');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    await root.withActor(SYSTEM, (trx) => erase(trx, user.id));
    expect(await rejection(await postReset(token, 'short'))).toEqual(RESET_REJECTED);
  });

  it('loses to a password change that lands between its read and its update', async () => {
    const user = await createResetUser('raced');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    const winner = await hashPassword('the password that won');
    const raced = await whileHeld(
      root,
      (trx) =>
        trx.updateTable('users').set({ password_hash: winner }).where('id', '=', user.id).execute(),
      () => postReset(token),
    );
    expect(await rejection(raced)).toEqual(RESET_REJECTED);
    expect(await passwordHashOf(user.id)).toBe(winner);
  });

  it('loses to an erasure that lands between its read and its update', async () => {
    const user = await createResetUser('raced-erasure');
    const token = issueResetToken(resetKey, {
      userId: user.id,
      passwordHash: user.hash,
      restored: NEVER_RESTORED,
      now: NOW,
    });
    const raced = await whileHeld(
      root,
      (trx) => erase(trx, user.id),
      () => postReset(token),
    );
    expect(await rejection(raced)).toEqual(RESET_REJECTED);
    expect(await passwordHashOf(user.id)).toBe(user.hash);
  });
});
