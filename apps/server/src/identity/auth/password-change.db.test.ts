import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  createUser,
  errorOf,
  login,
  owner,
  PASSWORD,
  SYSTEM,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { reauthenticatedHoursAgo } from '../../steps/approvals/testing.ts';
import { oneProofAtATime } from './proof.ts';
import { REAUTH_MAX_FAILURES } from './reauth.ts';
import { SESSION_COOKIE } from './session.ts';

const WRONG = 'not the right password';
const NEW_PASSWORD = 'a brand new passphrase';
const lines: string[] = [];

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, pino({ level: 'debug' }, { write: (line: string) => lines.push(line) }));
});

afterEach(() => {
  const logged = lines.splice(0).join('\n');
  for (const password of [PASSWORD, WRONG, NEW_PASSWORD]) expect(logged).not.toContain(password);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

interface Member {
  readonly id: string;
  readonly auth: Auth;
}

async function member(label: string): Promise<Member> {
  const id = await createUser(label);
  return { id, auth: await login(label) };
}

function cookieOf(auth: Auth): string {
  if (!('cookie' in auth)) throw new Error('not a session');
  return auth.cookie;
}

async function post(auth: Auth, path: string, body: unknown): Promise<Response> {
  return await app.request(`${BASE}${path}`, {
    method: 'POST',
    headers: { cookie: cookieOf(auth), origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function changePassword(auth: Auth, currentPassword: string, newPassword = NEW_PASSWORD) {
  return post(auth, '/v1/auth/password/change', { currentPassword, newPassword });
}

async function signIn(label: string, password: string): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${label}@example.test`, password }),
  });
}

async function meStatus(auth: Auth): Promise<number> {
  return (await app.request(`${BASE}/v1/me`, { headers: { cookie: cookieOf(auth) } })).status;
}

function sessionsOf(userId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('sessions')
      .select(['id', 'reauthenticated_at', 'expires_at', 'idle_expires_at'])
      .where('user_id', '=', userId)
      .orderBy('id')
      .execute(),
  );
}

function eventsOf(userId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('security_events')
      .select(['kind', 'detail'])
      .where('user_id', '=', userId)
      .where('kind', 'in', ['auth.reauth_failed', 'user.password_changed'])
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
}

describe('POST /v1/auth/password/change', () => {
  it('sets the new password, moves this session to a new cookie and revokes the others', async () => {
    const { id, auth } = await member('changer');
    await owner.withActor(SYSTEM, (trx) =>
      sql`update sessions set expires_at = now() + interval '3 days',
                 idle_expires_at = now() + interval '3 days' where user_id = ${id}`.execute(trx),
    );
    const [current] = await sessionsOf(id);
    const other = await login('changer');
    await reauthenticatedHoursAgo(id, 13);
    expect(await sessionsOf(id)).toHaveLength(2);

    const response = await changePassword(auth, PASSWORD);
    expect(response.status).toBe(204);
    const [cookie = ''] = response.headers.getSetCookie();
    const maxAge = Number(/; Max-Age=(\d+)/.exec(cookie)?.[1]);
    expect(maxAge).toBeGreaterThan(3 * 86_400 - 60);
    expect(maxAge).toBeLessThanOrEqual(3 * 86_400);

    const left = await sessionsOf(id);
    expect(left).toHaveLength(1);
    expect(Date.now() - (left[0]?.reauthenticated_at.getTime() ?? 0)).toBeLessThan(60_000);
    expect(await meStatus({ cookie: cookie.split(';')[0] ?? '' })).toBe(200);
    expect(await meStatus(auth)).toBe(401);
    expect(await meStatus(other)).toBe(401);
    expect(left[0]).toMatchObject({
      expires_at: current?.expires_at,
      idle_expires_at: current?.idle_expires_at,
    });
    expect(await eventsOf(id)).toEqual([{ kind: 'user.password_changed', detail: {} }]);

    expect((await signIn('changer', PASSWORD)).status).toBe(401);
    const fresh = await signIn('changer', NEW_PASSWORD);
    expect(fresh.status).toBe(200);
    expect(fresh.headers.getSetCookie().some((c) => c.startsWith(`${SESSION_COOKIE}=`))).toBe(true);
  });

  it('refuses a wrong current password with 422 and keeps the session', async () => {
    const { id, auth } = await member('mistyped');
    const [session] = await sessionsOf(id);
    const response = await changePassword(auth, WRONG);
    expect(response.status).toBe(422);
    expect(await errorOf(response)).toMatchObject({
      code: 'unprocessable',
      details: [{ path: 'body.currentPassword', code: 'incorrect' }],
    });
    expect(await eventsOf(id)).toEqual([
      { kind: 'auth.reauth_failed', detail: { session: session?.id, reason: 'password_change' } },
    ]);
    expect(await meStatus(auth)).toBe(200);
    expect((await signIn('mistyped', PASSWORD)).status).toBe(200);
  });

  it('revokes the session on the fifth failure, counted with re-login failures', async () => {
    const { id, auth } = await member('guesser');
    for (let i = 1; i < REAUTH_MAX_FAILURES; i++) {
      const response =
        i % 2 === 0
          ? await post(auth, '/v1/auth/reauthenticate', { password: WRONG })
          : await changePassword(auth, WRONG);
      expect(response.status).toBe(i % 2 === 0 ? 401 : 422);
    }
    expect(await sessionsOf(id)).toHaveLength(1);
    expect(await meStatus(auth)).toBe(200);

    const last = await changePassword(auth, WRONG);
    expect(last.status).toBe(401);
    expect((await errorOf(last)).message).toBe('Too many failed attempts: sign in again.');
    expect(await sessionsOf(id)).toEqual([]);
    expect(await meStatus(auth)).toBe(401);
    expect((await signIn('guesser', PASSWORD)).status).toBe(200);
  });

  it('refuses the same password again', async () => {
    const { id, auth } = await member('same-again');
    const response = await changePassword(auth, PASSWORD, PASSWORD);
    expect(response.status).toBe(422);
    expect(await errorOf(response)).toMatchObject({
      details: [{ path: 'body.newPassword', code: 'unchanged' }],
    });
    expect(await eventsOf(id)).toEqual([]);
  });

  it('refuses a new password that fails the policy', async () => {
    const { id, auth } = await member('weak');
    const response = await changePassword(auth, PASSWORD, 'short');
    expect(response.status).toBe(422);
    expect(await errorOf(response)).toMatchObject({
      code: 'unprocessable',
      details: [{ path: 'body.newPassword', code: 'too_short' }],
    });
    expect(await eventsOf(id)).toEqual([]);
    expect((await signIn('weak', PASSWORD)).status).toBe(200);
  });

  it('waits in the same line as other password checks of the person', async () => {
    const { id, auth } = await member('patient');
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const line = Array.from({ length: 5 }, () => oneProofAtATime(id, () => held));
    const refused = await changePassword(auth, PASSWORD);
    release();
    await Promise.all(line);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('5');
    expect((await changePassword(auth, PASSWORD)).status).toBe(204);
  });
});
