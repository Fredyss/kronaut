import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BASE, createTestInstance, createTestUser, loginAs } from '../../base/http/testing.ts';

const DAY_HOURS = 24;
const START = Temporal.Now.instant();

let test: TestDatabase;
let db: Database;
let app: Hono;
let now = START;

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  ({ app } = createTestInstance({ db, clock: () => now }));
  await createTestUser(db, 'lifecycle');
});

afterAll(async () => {
  await db?.destroy();
  await test?.stop();
});

beforeEach(() => {
  now = START;
});

function at(days: number, minutes = 0): void {
  now = START.add({ hours: days * DAY_HOURS, minutes });
}

async function me(cookie: string): Promise<number> {
  return (await app.request(`${BASE}/v1/me`, { headers: { cookie } })).status;
}

function logout(cookie: string): Promise<Response> {
  const headers = { cookie, origin: BASE };
  return Promise.resolve(app.request(`${BASE}/v1/auth/logout`, { method: 'POST', headers }));
}

describe('session_lifecycle (AUTH-03)', () => {
  it('ends a session after 7 days without use', async () => {
    const { cookie } = await loginAs(app, 'lifecycle');
    at(7, 1);
    expect(await me(cookie)).toBe(401);
  });

  it('extends a session in use, but never past 30 days', async () => {
    const { cookie } = await loginAs(app, 'lifecycle');
    for (const day of [6, 12, 18, 24, 29]) {
      at(day);
      expect(await me(cookie), `day ${day}`).toBe(200);
    }
    at(30, 1);
    expect(await me(cookie)).toBe(401);
  });

  it('ends only the session that signs out, at once', async () => {
    const first = await loginAs(app, 'lifecycle');
    const second = await loginAs(app, 'lifecycle');
    expect(first.cookie).not.toBe(second.cookie);
    expect((await logout(first.cookie)).status).toBe(204);
    expect(await me(first.cookie)).toBe(401);
    expect(await me(second.cookie)).toBe(200);
  });
});
