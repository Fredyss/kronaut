import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { AccessGate } from '../../../base/http/caller/access.ts';
import {
  BASE,
  createTestInstance,
  createTestUser,
  type TestInstance,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { SESSION_COOKIE } from '../session.ts';
import { lookupLogin } from '../store.ts';

const ADMIN = 'admin@example.test';
const PASSWORD = 'canary-7d1e passphrase';
const BODY = {
  ...{ password: PASSWORD, workspace: 'Žltá Kancelária' },
  ...{ timezone: 'Europe/Bratislava', locale: 'sk' },
};
const SERVICE_TOKEN = 'service';

let test: TestDatabase;
let root: Database;
let db: Database;
let instance: TestInstance;
let lines: string[] = [];
let people = 0;

const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
const access: AccessGate = {
  verify: async (token) => {
    if (token === null) return { ok: false, reason: 'missing' };
    return { ok: true, email: token === SERVICE_TOKEN ? null : decodeURIComponent(token) };
  },
};

async function asOwner<T>(query: RawBuilder<T>): Promise<T[]> {
  return await root.withActor({ kind: 'cli' }, async (trx) => (await query.execute(trx)).rows);
}

interface Send {
  readonly body?: Readonly<Record<string, unknown>>;
  readonly origin?: string;
  readonly cookie?: string;
  readonly on?: TestInstance;
}

function signUp(
  vouched: string | null,
  { body = {}, origin = BASE, on = instance, cookie }: Send = {},
) {
  const headers = new Headers({ 'content-type': 'application/json', origin });
  if (vouched !== null) headers.set('cf-access-jwt-assertion', encodeURIComponent(vouched));
  if (cookie !== undefined) headers.set('cookie', cookie);
  const init = {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: vouched, ...BODY, ...body }),
  };
  return on.app.request(`${BASE}/v1/auth/sign-up`, init);
}

async function offered(vouched: string, on = instance): Promise<unknown> {
  const headers = { 'cf-access-jwt-assertion': encodeURIComponent(vouched) };
  const response = await on.app.request(`${BASE}/v1/auth/sign-up`, { headers });
  expect(response.status).toBe(200);
  return await response.json();
}

function signIn(email: string) {
  return instance.app.request(`${BASE}/v1/auth/login`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: BASE,
      'cf-access-jwt-assertion': encodeURIComponent(email),
    },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
}

function newAddress(): string {
  return `friend-${++people}@example.test`;
}

function accounts(email: string) {
  return asOwner(sql<{ id: string; password_hash: string | null }>`
    select id, password_hash from users where email_normalized = ${email}`);
}

function cookieOf(response: Response): string {
  const [cookie = ''] = (response.headers.get('set-cookie') ?? '').split(';');
  expect(cookie).toContain(SESSION_COOKIE);
  return cookie;
}

async function meWith(vouched: string, response: Response): Promise<unknown> {
  const headers = {
    cookie: cookieOf(response),
    'cf-access-jwt-assertion': encodeURIComponent(vouched),
  };
  return await (await instance.app.request(`${BASE}/v1/me`, { headers })).json();
}

function eventsOf(userId: string | undefined) {
  return asOwner(sql`
    select kind, detail->>'way' as way from security_events where user_id = ${userId} order by kind`);
}

async function withoutPassword(): Promise<string> {
  const email = newAddress();
  await asOwner(
    sql`select auth_create_user(${email}, ${email}, 'Made by the operator', null, 'en')`,
  );
  return email;
}

beforeAll(async () => {
  test = await startTestDatabase();
  root = createDatabase({ connectionString: test.ownerUrl });
  db = createDatabase({ connectionString: test.appUrl });
  await installJobQueue(test.ownerUrl, root);
  instance = createTestInstance({
    ...{ db, logger, access, instanceAdmins: [ADMIN] },
    accessSignUp: true,
  });
});

beforeEach(() => {
  lines = [];
});

afterAll(async () => {
  await root?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('signing up with the address Access vouched for (AUTH-09)', () => {
  it('makes one account with its own empty workspace and signs the person in', async () => {
    const email = newAddress();
    expect(await offered(email)).toEqual({ state: 'new', email });
    const response = await signUp(email.toUpperCase());
    expect(response.status).toBe(204);
    const [account, ...more] = await accounts(email);
    expect(more).toEqual([]);
    const workspaces = await asOwner(sql`
      select w.name, w.timezone, w.slug, m.role, m.can_approve, u.ui_locale, u.display_name
        from memberships m join workspaces w on w.id = m.workspace_id join users u on u.id = m.user_id
       where m.user_id = ${account?.id}`);
    expect(workspaces).toEqual([
      {
        name: BODY.workspace,
        timezone: BODY.timezone,
        slug: expect.stringMatching(/^zlta-kancelaria-[0-9a-f]{12}$/),
        role: 'owner',
        can_approve: true,
        ui_locale: 'sk',
        display_name: email.split('@')[0],
      },
    ]);
    expect(await eventsOf(account?.id)).toEqual([
      { kind: 'auth.login_succeeded', way: null },
      { kind: 'user.password_reset', way: 'sign_up' },
      { kind: 'user.signed_up', way: null },
    ]);
    const me = await meWith(email, response);
    expect(me).toMatchObject({
      user: { email },
      secondFactor: { state: 'none', setupUntil: expect.any(String) },
      workspaces: [{ name: BODY.workspace }],
    });
    expect(await offered(email)).toEqual({ state: 'ready', email });
    for (const secret of [email, PASSWORD]) expect(lines.join('')).not.toContain(secret);
  });

  it.each(['EST5EDT', 'Etc/Unknown', '+02:00', ''])(
    'starts in UTC when the browser names the time zone "%s"',
    async (timezone) => {
      const email = newAddress();
      expect((await signUp(email, { body: { timezone } })).status).toBe(204);
      const zones = await asOwner(sql`
      select w.timezone from memberships m join workspaces w on w.id = m.workspace_id
        join users u on u.id = m.user_id where u.email_normalized = ${email}`);
      expect(zones).toEqual([{ timezone: 'UTC' }]);
    },
  );

  it.each(['o&m', 'jo/x', 'ján'])(
    'takes the address of %s, as the command line does',
    async (name) => {
      const email = `${name}-${++people}@example.test`;
      expect(await offered(email)).toEqual({ state: 'new', email });
      expect((await signUp(email)).status).toBe(204);
      expect(await accounts(email)).toHaveLength(1);
    },
  );

  it.each([
    ['an accented domain', 'jan@žilina.test', 'jan@xn--ilina-tib.test'],
    [
      'a capital that Unicode writes in two parts',
      'J\u030Cana@example.test',
      '\u01F0ana@example.test',
    ],
  ])('knows an address with %s in each spelling', async (_case, typed, email) => {
    expect(await offered(typed)).toEqual({ state: 'new', email });
    expect((await signUp(typed, { body: { email } })).status).toBe(204);
    expect(await accounts(email)).toHaveLength(1);
    for (const spelling of [typed, email]) {
      expect(await offered(spelling)).toEqual({ state: 'ready', email });
      expect((await signUp(spelling)).status).toBe(409);
      expect((await signIn(spelling)).status).toBe(200);
    }
  });

  it.each([
    ['jan@čadca.test', 'jan@čadca.test'],
    ['T\u0308ana@example.test', 't\u0308ana@example.test'],
    ['MA\u03AA\u0301OS@example.test', 'ma\u03CA\u0301os@example.test'],
    ['J\u030Ca\u01F0@example.test', 'j\u030Ca\u01F0@example.test'],
  ])(
    'finds the account of %s that was stored before addresses had one spelling',
    async (typed, stored) => {
      await asOwner(sql`select auth_create_user(${typed}, ${stored}, 'Made before', null, 'en')`);
      expect(await offered(typed)).toMatchObject({ state: 'no_password' });
      expect((await signUp(typed)).status).toBe(204);
      expect((await signIn(typed)).status).toBe(200);
      expect(await accounts(stored)).toEqual([
        { id: expect.any(String), password_hash: expect.any(String) },
      ]);
    },
  );

  it.each([
    ['the older account first', 'one', ['one@žilina.test', 'one@xn--ilina-tib.test']],
    ['the newer account first', 'two', ['two@xn--ilina-tib.test', 'two@žilina.test']],
  ])(
    'opens the account with the spelling of today also when a mailbox has two, %s',
    async (_order, name, stored) => {
      const ids = new Map<string, string | undefined>();
      for (const email of stored) {
        const [made] = await asOwner(sql<{ id: string }>`
        select auth_create_user(${email}, ${email}, 'Made before', null, 'en') as id`);
        ids.set(email, made?.id);
      }
      const email = `${name}@xn--ilina-tib.test`;
      const found = await db.withActor({ kind: 'system' }, (trx) =>
        lookupLogin(trx, email, new URL(BASE).hostname),
      );
      expect(found?.user_id).toBe(ids.get(email));
    },
  );

  it('opens an older account by its own address only, not with more behind the domain', async () => {
    const stored = 'eva@žilina.test';
    await asOwner(sql`select auth_create_user(${stored}, ${stored}, 'Made before', null, 'en')`);
    expect((await signUp(stored)).status).toBe(204);
    expect((await signIn('eva@xn--ilina-tib.test')).status).toBe(200);
    for (const behind of ['/1', '?2', '%20']) {
      expect((await signIn(`eva@xn--ilina-tib.test${behind}`)).status).toBe(401);
    }
  });

  it('makes nothing when the page showed another address', async () => {
    const [email, shown] = [newAddress(), newAddress()];
    const response = await signUp(email, { body: { email: shown } });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { details: [{ path: 'email', code: 'address_changed' }] },
    });
    expect(response.headers.get('set-cookie')).toBeNull();
    expect([...(await accounts(email)), ...(await accounts(shown))]).toEqual([]);
  });

  it('makes a second account in a browser that is signed in to another one', async () => {
    const [first, second] = [newAddress(), newAddress()];
    const cookie = cookieOf(await signUp(first));
    const response = await signUp(second, { cookie });
    expect(response.status).toBe(204);
    expect(await meWith(second, response)).toMatchObject({
      user: { email: second },
      workspaces: [{ name: BODY.workspace }],
    });
    expect(await accounts(first)).toHaveLength(1);
  });

  it('changes nothing for an account that has a password', async () => {
    const label = `known-${++people}`;
    const email = `${label}@example.test`;
    await createTestUser(db, label);
    const before = await accounts(email);
    const response = await signUp(email);
    expect(response.status).toBe(409);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(await accounts(email)).toEqual(before);
  });

  it('gives an account without a password its first one, and no workspace', async () => {
    const email = await withoutPassword();
    expect(await offered(email)).toEqual({ state: 'no_password', email });
    const response = await signUp(email, { body: { workspace: undefined } });
    expect(response.status).toBe(204);
    const [account, ...more] = await accounts(email);
    expect(more).toEqual([]);
    expect(await eventsOf(account?.id)).toEqual([
      { kind: 'auth.login_succeeded', way: null },
      { kind: 'user.password_reset', way: 'sign_up' },
    ]);
    expect(await meWith(email, response)).toMatchObject({ user: { email }, workspaces: [] });
  });

  it('makes one account for two requests at once, with one password', async () => {
    const email = newAddress();
    const both = await Promise.all([
      signUp(email),
      signUp(email, { body: { password: 'another long passphrase' } }),
    ]);
    expect(both.map(({ status }) => status).sort()).toEqual([204, 409]);
    const [account, ...more] = await accounts(email);
    expect(more).toEqual([]);
    expect(
      await asOwner(sql`select 1 from memberships where user_id = ${account?.id}`),
    ).toHaveLength(1);
  });

  it.each([
    ['a short password', { password: 'short' }],
    ['no workspace name', { workspace: undefined }],
    ['an empty workspace name', { workspace: '   ' }],
    ['a control character in the name', { workspace: 'a\u0000b' }],
    ['a name that is too long once normalized', { workspace: '\u0958'.repeat(120) }],
  ])('makes nothing with %s', async (_what, body) => {
    const email = newAddress();
    const response = await signUp(email, { body });
    expect(response.status).toBe(422);
    expect(response.headers.get('set-cookie')).toBeNull();
    expect(await accounts(email)).toEqual([]);
  });
});

describe('who can not sign up (AUTH-09)', () => {
  async function refused(vouched: string | null, send: Send = {}) {
    const before = await asOwner(sql`select id from users order by id`);
    const response = await signUp(vouched, send);
    expect(response.status).toBe(403);
    expect(await asOwner(sql`select id from users order by id`)).toEqual(before);
  }

  it('is nobody without the setting', async () => {
    const off = createTestInstance({ db, access });
    expect(await offered(newAddress(), off)).toEqual({ state: 'closed' });
    await refused(newAddress(), { on: off });
  });

  it('is nobody without the Access check, whatever the header says', async () => {
    const open = createTestInstance({ db, accessSignUp: true });
    expect(await offered(newAddress(), open)).toEqual({ state: 'closed' });
    await refused(newAddress(), { on: open });
  });

  it.each([
    ['a request without an assertion', null],
    ['a service token', SERVICE_TOKEN],
    ['an instance admin', 'Admin@Example.test'],
    ['an assertion whose address is not one', 'not an address'],
  ])('is not %s', async (_who, vouched) => {
    if (vouched !== null) expect(await offered(vouched)).toEqual({ state: 'closed' });
    await refused(vouched);
  });

  it('is not another website that uses the browser of an allowed person', async () => {
    await refused(newAddress(), { origin: 'https://evil.example' });
  });

  it('needs a known language', async () => {
    const email = newAddress();
    expect((await signUp(email, { body: { locale: 'de' } })).status).toBe(400);
    expect(await accounts(email)).toEqual([]);
  });
});
