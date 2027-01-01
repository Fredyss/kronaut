import { createHmac, randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { Hono } from 'hono';
import { sql } from 'kysely';
import { type Logger, pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { auditsAbout } from '../../access/audit/testing.ts';
import { accessExempt, createHttpApp, deriveHttpKeys } from '../../base/http/pipeline/kernel.ts';
import { authenticate } from '../../identity/auth/authenticate.ts';
import { guardSession } from '../../identity/auth/session-guard.ts';
import { installJobQueue } from '../../infrastructure/jobs/job-queue.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { registerSecretApp } from '../cli/provider-apps.ts';
import { runMetaLifecycle } from './lifecycle.ts';
import { META_BODY_LIMITS, metaRoutes } from './routes.ts';
import { requestHash } from './signed-request.ts';
import { reconnectAccount, seedAccount } from './testing.ts';

const BASE = 'https://kronaut.example.test';
const SYSTEM: Actor = { kind: 'system' };
const CLI: Actor = { kind: 'cli' };
const FB_SECRET = 'CANARY_facebook_app_secret';
const IG_SECRET = 'CANARY_instagram_app_secret';
const TH_SECRET = 'CANARY_threads_app_secret';
const USER_ID = '10203040506070809';
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

let test: TestDatabase;
let db: Database;
let root: Database;
let operator: Database;
let app: Hono;
let logger: Logger;
let broker: TestBroker;
const brokers: TestBroker[] = [];
let freshApp: () => Promise<Hono>;
let igApp: string;
const lines: string[] = [];
const signedRequests: string[] = [];
const workspaces: string[] = [];
const accounts: Record<string, string> = {};

function sign(payload: unknown, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signed = `${createHmac('sha256', secret).update(encoded).digest('base64url')}.${encoded}`;
  signedRequests.push(signed);
  return signed;
}

function payload(extra: Record<string, unknown> = {}) {
  return { algorithm: 'HMAC-SHA256', issued_at: 1_798_000_000, user_id: USER_ID, ...extra };
}

function post(path: string, body: string, headers: Record<string, string> = FORM) {
  return app.request(`${BASE}/v1/meta/${path}`, { method: 'POST', headers, body });
}

function callback(path: string, signedRequest: string) {
  return post(path, new URLSearchParams({ signed_request: signedRequest }).toString());
}

async function status(code: string, language?: string): Promise<string> {
  const headers: Record<string, string> =
    language === undefined ? {} : { 'accept-language': language };
  const response = await app.request(`${BASE}/v1/meta/deletion/${code}`, { headers });
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  return await response.text();
}

async function requestRow(provider: string, kind: string, signed: string) {
  return await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('meta_lifecycle_requests')
      .select(['id', 'subject_id', 'matched', 'completed_at'])
      .where('provider', '=', provider)
      .where('kind', '=', kind)
      .where('request_hash', '=', requestHash(signed))
      .executeTakeFirstOrThrow(),
  );
}

async function account(label: string) {
  return await root.withActor(CLI, async (trx) => {
    const row = await trx
      .selectFrom('social_accounts')
      .select([
        'status',
        'status_reason',
        'display_name',
        'handle',
        'profile_url',
        'provider_subject_id',
      ])
      .where('id', '=', accounts[label] ?? '')
      .executeTakeFirstOrThrow();
    const { n } = await trx
      .selectFrom('account_credentials')
      .select(sql<number>`count(*)::integer`.as('n'))
      .where('social_account_id', '=', accounts[label] ?? '')
      .executeTakeFirstOrThrow();
    return { ...row, credentials: n };
  });
}

async function provisionWorkspaces(): Promise<void> {
  const userId = await db.withActor(SYSTEM, async (trx) => {
    const result = await sql<{ id: string }>`
      select auth_create_user('o@example.test', 'o@example.test', 'O', 'h', 'en') as id
    `.execute(trx);
    return result.rows[0]?.id ?? '';
  });
  for (const slug of ['meta-a', 'meta-b']) {
    const id = await db.withActor({ kind: 'user', id: userId }, async (trx) => {
      const result = await sql<{ workspace_id: string }>`
        select workspace_id from provision_organization('Org', 'Workspace', ${slug}, 'UTC')
      `.execute(trx);
      return result.rows[0]?.workspace_id ?? '';
    });
    workspaces.push(id);
  }
}

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  root = createDatabase({ connectionString: test.ownerUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
  await installJobQueue(test.ownerUrl, root);
  const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
  logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  const commands = { db: operator, keyring, logger: pino({ level: 'silent' }) };
  const fb = await registerSecretApp(commands, 'facebook', 'fb-client', FB_SECRET);
  const ig = await registerSecretApp(commands, 'instagram', 'ig-client', IG_SECRET);
  igApp = ig;
  const th = await registerSecretApp(commands, 'threads', 'th-client', TH_SECRET);
  await root.withActor(CLI, (trx) =>
    trx
      .updateTable('provider_apps')
      .set({ status: 'misconfigured' })
      .where('id', '=', th)
      .execute(),
  );
  const keys = deriveHttpKeys(randomBytes(32));
  const deps = { db, subjectKey: keys.metaSubject, publicBaseUrl: BASE };
  const url = test.brokerUrl;
  const http = { db, keys, logger, clock: () => Temporal.Now.instant(), publicBaseUrl: BASE };
  freshApp = async () => {
    broker = startTestBroker(url, { keyring, logger });
    brokers.push(broker);
    return createHttpApp(
      {
        ...http,
        readiness: async () => true,
        routeBodyLimits: META_BODY_LIMITS,
        authenticate,
        guardSession,
      },
      metaRoutes({ ...deps, broker: broker.client }),
    );
  };
  app = await freshApp();
  await provisionWorkspaces();
  const facebook = { provider: 'facebook', appId: fb };
  const byAccount = { accountId: USER_ID, subjectId: null };
  for (const fixture of [
    { ...facebook, label: 'fbA', workspace: 0, accountId: '1', subjectId: USER_ID },
    { ...facebook, label: 'fbB', workspace: 1, accountId: '2', subjectId: USER_ID },
    { ...facebook, label: 'other', workspace: 1, accountId: '3', subjectId: '99' },
    { ...byAccount, label: 'ig', workspace: 0, provider: 'instagram', appId: ig },
    { ...byAccount, label: 'th', workspace: 1, provider: 'threads', appId: th },
  ]) {
    const { workspace, ...channel } = fixture;
    accounts[fixture.label] = await seedAccount(root, workspaces[workspace] ?? '', channel);
  }
});

afterEach(() => {
  const logged = lines.splice(0).join('\n');
  for (const secret of [USER_ID, FB_SECRET, IG_SECRET, TH_SECRET, ...signedRequests]) {
    expect(logged).not.toContain(secret);
  }
});

afterAll(async () => {
  await Promise.all(brokers.map((one) => one.stop()));
  await Promise.all([db?.destroy(), root?.destroy(), operator?.destroy()]);
  await test?.stop();
});

async function audited(action: string, names: readonly string[]) {
  const ids = names.map((name) => accounts[name] ?? '');
  const rows = await root.withActor(CLI, (trx) =>
    trx
      .selectFrom('audit_events')
      .select('resource_id')
      .where('action', '=', action)
      .where('resource_id', 'in', ids)
      .execute(),
  );
  return rows.map((row) => row.resource_id).sort();
}

async function requestDeletion(signed: string): Promise<string> {
  const response = await callback('facebook/deletion', signed);
  return ((await response.json()) as { confirmation_code: string }).confirmation_code;
}

describe('meta data deletion', () => {
  it('answers a valid deletion request with a status url and a confirmation code', async () => {
    const response = await callback('facebook/deletion', sign(payload(), FB_SECRET));
    expect(response.status).toBe(200);
    const body = (await response.json()) as { url: string; confirmation_code: string };
    expect(body.confirmation_code).toMatch(/^[A-Z2-7]{20}$/);
    expect(body.url).toBe(`${BASE}/v1/meta/deletion/${body.confirmation_code}`);
  });

  it('refuses a wrong secret, a bad algorithm, a malformed body or an unknown network (HOOK-01)', async () => {
    const refused = [
      await callback('facebook/deletion', sign(payload(), 'not-the-secret')),
      await callback('facebook/deletion', sign(payload(), IG_SECRET)),
      await callback('facebook/deletion', sign(payload({ algorithm: 'HMAC-SHA1' }), FB_SECRET)),
      await callback('facebook/deletion', sign(payload({ user_id: '' }), FB_SECRET)),
      await callback('facebook/deletion', 'no-dot-here'),
      await callback('facebook/deletion', `.${sign(payload(), FB_SECRET)}`),
    ];
    const bodies = await Promise.all(
      refused.map(async (response) => (await response.json()) as object),
    );
    expect(refused.map((response) => response.status)).toEqual(refused.map(() => 400));
    for (const body of bodies) {
      expect(body).toMatchObject({
        error: { code: 'invalid_request', message: 'The signed request is invalid.' },
      });
    }
    expect((await post('facebook/deletion', 'other=1')).status).toBe(400);
    expect((await post('facebook/deletion', '%FF', FORM)).status).toBe(400);
    expect(
      (await post('facebook/deletion', 'x', { 'content-type': 'application/json' })).status,
    ).toBe(415);
    expect((await callback('linkedin/deletion', sign(payload(), FB_SECRET))).status).toBe(404);
    const huge = await callback('facebook/deletion', 'a'.repeat(9 * 1024));
    expect(huge.status).toBe(413);
  });

  it('returns the same code when the signature is only written differently (HOOK-01)', async () => {
    const signed = sign(payload({ issued_at: 1_798_000_009 }), FB_SECRET);
    const [signature = '', body] = signed.split('.');
    const last = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const other = last[last.indexOf(signature.at(-1) ?? '') + 1];
    const variants = [`${signature}=.${body}`, `${signature.slice(0, -1)}${other}.${body}`];
    signedRequests.push(...variants);
    const code = await requestDeletion(signed);
    expect(code).toHaveLength(20);
    for (const variant of variants) expect(await requestDeletion(variant)).toBe(code);
  });

  it('returns the same code for a replayed request (HOOK-01)', async () => {
    const signed = sign(payload(), FB_SECRET);
    const code = await requestDeletion(signed);
    expect(await requestDeletion(signed)).toBe(code);
  });

  it('treats the same signed request on deauthorize as a separate request', async () => {
    const deauthorize = await callback('facebook/deauthorize', sign(payload(), FB_SECRET));
    expect(deauthorize.status).toBe(204);
  });

  it('wipes the matching channels in every workspace and reports it on the status page', async () => {
    const signed = sign(payload(), FB_SECRET);
    const code = await requestDeletion(signed);
    expect(await status(code)).toBe('Kronaut received your request and is deleting your data.');
    const { id } = await requestRow('facebook', 'deletion', signed);
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(2);
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBeNull();
    for (const label of ['fbA', 'fbB']) {
      expect(await account(label)).toEqual({
        status: 'disconnected',
        status_reason: 'data_deletion_requested',
        display_name: '',
        handle: null,
        profile_url: null,
        provider_subject_id: null,
        credentials: 0,
      });
    }
    expect(await account('other')).toMatchObject({
      status: 'active',
      display_name: 'other name',
      credentials: 1,
    });
    expect(await requestRow('facebook', 'deletion', signed)).toMatchObject({
      subject_id: null,
      matched: 2,
    });
    expect(await audited('channel.data_deleted', ['fbA', 'fbB', 'other'])).toEqual(
      [accounts.fbA, accounts.fbB].sort(),
    );
    const done = await status(code);
    expect(done).toMatch(
      /^Done\. Kronaut deleted the data of 2 channels\. The posts .* stay, because/,
    );
    expect(done).toContain(
      "Meta's IDs of the account and of its posts stay too: Kronaut needs them",
    );
    await reconnectAccount(root, accounts.fbA ?? '', USER_ID);
    await root.withActor(CLI, (trx) =>
      trx
        .updateTable('meta_lifecycle_requests')
        .set({ completed_at: null, subject_id: USER_ID })
        .where('id', '=', id)
        .execute(),
    );
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(2);
    expect(await account('fbA'), 'connected again meanwhile').toMatchObject({
      status: 'active',
      credentials: 1,
    });
    expect(await requestRow('facebook', 'deletion', signed)).toMatchObject({ matched: 2 });
    expect(await status(code, 'de-AT, sk;q=0.8, cs;q=0.5')).toMatch(
      /^Hotovo\. Kronaut vymazal údaje z 2 kanálov\. .* zostávajú, lebo .* pridelila Meta/,
    );
    expect(await status(code, 'cs-CZ')).toMatch(
      /^Hotovo\. Kronaut smazal údaje z 2 kanálů\. .* zůstávají, protože .* přidělila Meta/,
    );
    expect(await status('A'.repeat(20))).toBe('Unknown confirmation code.');
    expect(await status('not-a-code', 'sk')).toBe('Neznámy potvrdzovací kód.');
  });

  it('flags an Instagram channel matched by account id as revoked and deletes its credentials', async () => {
    const signed = sign(payload(), IG_SECRET);
    const response = await callback('instagram/deauthorize', signed);
    expect(response.status).toBe(204);
    const { id } = await requestRow('instagram', 'deauthorize', signed);
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(1);
    expect(await account('ig')).toMatchObject({
      status: 'needs_reauth',
      status_reason: 'auth_revoked',
      display_name: 'ig name',
      credentials: 0,
    });
    const incidents = await root.withActor(CLI, (trx) =>
      trx
        .selectFrom('channel_incidents')
        .select('kind')
        .where('social_account_id', '=', accounts.ig ?? '')
        .execute(),
    );
    expect(incidents).toEqual([{ kind: 'auth_revoked' }]);
    expect(await audited('channel.deauthorized', ['ig', 'other'])).toEqual([accounts.ig]);
    expect(await audited('channel.needs_reauth', ['ig', 'other'])).toEqual([]);
    expect(
      (await root.withActor(CLI, (trx) => auditsAbout(trx, accounts.ig ?? ''))).at(-1),
    ).toMatchObject({
      action: 'channel.deauthorized',
      error_code: 'auth_revoked',
      correlation_id: id,
    });
    expect(await audited('channel.credentials_deleted', ['ig'])).toEqual([]);
  });

  it('records the credentials it deletes of a channel that is no longer active, once', async () => {
    const accountId = '555';
    const at = { workspace: 0, provider: 'instagram', appId: igApp };
    const { workspace, ...left } = { ...at, label: 'left', accountId, subjectId: null };
    accounts.left = await seedAccount(root, workspaces[workspace] ?? '', left);
    const { numUpdatedRows } = await root.withActor(CLI, (trx) =>
      trx
        .updateTable('social_accounts')
        .set({ status: 'disconnected', status_reason: 'user' })
        .where('id', '=', accounts.left ?? '')
        .executeTakeFirst(),
    );
    expect(numUpdatedRows).toBe(1n);
    for (const issued_at of [1_798_000_002, 1_798_000_003]) {
      const signed = sign(payload({ user_id: accountId, issued_at }), IG_SECRET);
      expect((await callback('instagram/deauthorize', signed)).status).toBe(204);
      const { id } = await requestRow('instagram', 'deauthorize', signed);
      expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(0);
      expect(await account('left')).toMatchObject({ status: 'disconnected', credentials: 0 });
    }
    expect(await audited('channel.credentials_deleted', ['left'])).toEqual([accounts.left]);
    const [row] = await root.withActor(CLI, (trx) => auditsAbout(trx, accounts.left ?? ''));
    expect(row?.args_summary).toEqual({ reason: 'deauthorized' });
    expect(await audited('channel.deauthorized', ['left'])).toEqual([]);
  });

  it('accepts a misconfigured app and matches a Threads channel by account id', async () => {
    const signed = sign(payload(), TH_SECRET);
    const response = await callback('threads/deletion', signed);
    expect(response.status).toBe(200);
    const { id } = await requestRow('threads', 'deletion', signed);
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(1);
    expect(await account('th')).toMatchObject({
      status: 'disconnected',
      status_reason: 'data_deletion_requested',
      credentials: 0,
    });
  });

  it('refuses a network without exactly one usable app', async () => {
    const refused = async (provider: string, secret: string) => {
      const response = await (await freshApp()).request(`${BASE}/v1/meta/${provider}/deletion`, {
        method: 'POST',
        headers: FORM,
        body: new URLSearchParams({ signed_request: sign(payload(), secret) }).toString(),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { code: 'invalid_request', message: 'The signed request is invalid.' },
      });
    };
    await root.withActor(CLI, (trx) =>
      trx
        .updateTable('provider_apps')
        .set({ status: 'disabled' })
        .where('provider', '=', 'threads')
        .execute(),
    );
    await refused('threads', TH_SECRET);
    await root.withActor(CLI, (trx) =>
      trx
        .insertInto('provider_apps')
        .values({ provider: 'facebook', client_id: 'second' })
        .execute(),
    );
    await refused('facebook', FB_SECRET);
    await root.withActor(CLI, async (trx) => {
      await trx
        .updateTable('provider_apps')
        .set({ status: 'misconfigured' })
        .where('provider', '=', 'threads')
        .execute();
      await trx.deleteFrom('provider_apps').where('client_id', '=', 'second').execute();
    });
  });

  it('ignores a disabled app and one of another instance beside the usable one', async () => {
    await root.withActor(CLI, (trx) =>
      trx
        .insertInto('provider_apps')
        .values([
          { provider: 'instagram', client_id: 'retired', status: 'disabled' },
          { provider: 'instagram', client_id: 'hosted', instance_host: 'other.example.test' },
        ])
        .execute(),
    );
    const response = await (await freshApp()).request(`${BASE}/v1/meta/instagram/deauthorize`, {
      method: 'POST',
      headers: FORM,
      body: new URLSearchParams({ signed_request: sign(payload(), IG_SECRET) }).toString(),
    });
    expect(response.status).toBe(204);
  });

  it('queues no work for a replay of a completed request (HOOK-01)', async () => {
    const signed = sign(payload({ user_id: '404' }), IG_SECRET);
    expect((await callback('instagram/deauthorize', signed)).status).toBe(204);
    const { id } = await requestRow('instagram', 'deauthorize', signed);
    expect(await runMetaLifecycle({ db, broker: broker.client, logger }, id)).toBe(0);
    expect((await requestRow('instagram', 'deauthorize', signed)).completed_at).not.toBeNull();
    const key = `meta:${id}`;
    await root.withActor(CLI, (trx) => sql`select graphile_worker.remove_job(${key})`.execute(trx));
    const replay = await callback('instagram/deauthorize', signed);
    expect(replay.status).toBe(204);
    const jobs = await root.withActor(CLI, (trx) =>
      sql`select 1 from graphile_worker.jobs where key = ${key}`.execute(trx),
    );
    expect(jobs.rows).toEqual([]);
  });

  it('finds a replay by network and kind, not by its hash alone', async () => {
    const signed = sign(payload({ issued_at: 1_798_000_001 }), FB_SECRET);
    await root.withActor(CLI, (trx) =>
      trx
        .insertInto('meta_lifecycle_requests')
        .values({
          provider: 'instagram',
          kind: 'deletion',
          request_hash: requestHash(signed),
          subject_hmac: randomBytes(32),
          subject_id: '1',
          confirmation_code: 'A2'.repeat(10),
        })
        .execute(),
    );
    expect((await callback('facebook/deauthorize', signed)).status).toBe(204);
    const first = await (await callback('facebook/deletion', signed)).json();
    const replay = await (await callback('facebook/deletion', signed)).json();
    expect(replay).toEqual(first);
  });

  it('exempts exactly the Meta callbacks and the status page from Access', () => {
    for (const provider of ['facebook', 'instagram', 'threads']) {
      expect(accessExempt('POST', `/v1/meta/${provider}/deletion`)).toBe(true);
      expect(accessExempt('POST', `/v1/meta/${provider}/deauthorize`)).toBe(true);
    }
    expect(accessExempt('GET', `/v1/meta/deletion/${'A2'.repeat(10)}`)).toBe(true);
    for (const [method, path] of [
      ['GET', '/v1/meta/facebook/deletion'],
      ['POST', '/v1/meta/linkedin/deletion'],
      ['POST', '/v1/meta/facebook/deletion/'],
      ['POST', '/v1/meta/facebook/other'],
      ['POST', `/v1/meta/deletion/${'A'.repeat(20)}`],
      ['GET', `/v1/meta/deletion/${'a'.repeat(20)}`],
      ['GET', `/v1/meta/deletion/${'A'.repeat(21)}`],
      ['HEAD', `/v1/meta/deletion/${'A'.repeat(20)}`],
      ['POST', '/x/v1/meta/facebook/deletion'],
    ] as const) {
      expect(accessExempt(method, path), `${method} ${path}`).toBe(false);
    }
  });
});
