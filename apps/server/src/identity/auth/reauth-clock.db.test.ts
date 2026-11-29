import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  createUser,
  login,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { REAUTH_MAX_FAILURES } from './reauth.ts';

const WRONG = 'not the right password';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, undefined, () => Temporal.Now.instant().add({ hours: 1 }));
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function cookieOf(auth: Auth): string {
  if (!('cookie' in auth)) throw new Error('not a session');
  return auth.cookie;
}

async function reauthenticate(auth: Auth): Promise<Response> {
  return await app.request(`${BASE}/v1/auth/reauthenticate`, {
    method: 'POST',
    headers: { cookie: cookieOf(auth), origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify({ password: WRONG }),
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
});
