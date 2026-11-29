import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  createUser,
  login,
  PASSWORD,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { REAUTH_MAX_FAILURES } from './reauth.ts';

const WRONG = 'not the right password';
const SKEW = { hours: 1 };

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, undefined, () => Temporal.Now.instant().add(SKEW));
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function cookieOf(auth: Auth): string {
  if (!('cookie' in auth)) throw new Error('not a session');
  return auth.cookie;
}

async function reauthenticate(auth: Auth, password = WRONG): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/reauthenticate`, {
    method: 'POST',
    headers: { cookie: cookieOf(auth), origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

describe('reauth failures with an app clock ahead of the database', () => {
  it('still revokes the session on the fifth failure', async () => {
    await createUser('skewed');
    const auth = await login('skewed');
    for (let i = 1; i < REAUTH_MAX_FAILURES; i++) {
      expect((await reauthenticate(auth)).status).toBe(401);
    }
    const me = () => app.request(`${BASE}/v1/me`, { headers: { cookie: cookieOf(auth) } });
    expect((await me()).status).toBe(200);
    await reauthenticate(auth);
    expect((await me()).status).toBe(401);
  });

  it('stamps a successful reauthentication with the app clock', async () => {
    await createUser('restamped');
    const auth = await login('restamped');
    const response = await reauthenticate(auth, PASSWORD);
    expect(response.status).toBe(200);
    const { reauthenticatedAt } = (await response.json()) as { reauthenticatedAt: string };
    const appNow = Temporal.Now.instant().add(SKEW).epochMilliseconds;
    expect(Math.abs(appNow - Date.parse(reauthenticatedAt))).toBeLessThan(60_000);
  });
});
