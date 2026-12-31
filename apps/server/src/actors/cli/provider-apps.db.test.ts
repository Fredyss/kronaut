import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { createKeyring } from '@kronaut/credentials';
import type { Actor } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { CompactSign, compactVerify, importJWK } from 'jose';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadProviderApp } from '../../infrastructure/credentials/credential-store.ts';
import { loadSigningKeys } from '../../infrastructure/credentials/signing-keys.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';

const execFileAsync = promisify(execFile);
const SYSTEM: Actor = { kind: 'system' };
const CLI_PATH = join(import.meta.dirname, '..', '..', 'cli.ts');
const PUBLIC_URL = 'https://kronaut.example.test';

let test: TestDatabase;
let fixture: PublishFixture;
let kek: Buffer;
const output: string[] = [];

interface CliResult {
  readonly code: number;
  readonly stdout: string;
}

async function cli(...args: string[]): Promise<CliResult> {
  return await cliWithStdin(undefined, ...args);
}

async function cliWithStdin(stdin: string | undefined, ...args: string[]): Promise<CliResult> {
  const env = {
    PATH: process.env.PATH ?? '',
    KRONAUT_OPERATOR_DATABASE_URL: test.operatorUrl,
    KRONAUT_PUBLIC_URL: PUBLIC_URL,
    KRONAUT_KEK_1: kek.toString('base64url'),
  };
  try {
    const running = execFileAsync(process.execPath, [CLI_PATH, ...args], { env });
    if (stdin !== undefined) running.child.stdin?.end(stdin);
    const { stdout, stderr } = await running;
    output.push(stdout, stderr);
    return { code: 0, stdout: stdout.trim() };
  } catch (err) {
    const failed = err as { code?: number; stdout?: string; stderr?: string };
    output.push(failed.stdout ?? '', failed.stderr ?? '');
    return { code: failed.code ?? -1, stdout: (failed.stdout ?? '').trim() };
  }
}

async function ok(...args: string[]): Promise<string> {
  const result = await cli(...args);
  expect(result.code, args.join(' ')).toBe(0);
  return result.stdout;
}

function keys(appId: string) {
  return fixture.brokerDb.withActor(SYSTEM, (trx) => loadSigningKeys(trx, fixture.keyring, appId));
}

function keyRow(appId: string, kid: string) {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('provider_app_keys')
      .select(['id', 'status', 'public_jwk'])
      .where('provider_app_id', '=', appId)
      .where('kid', '=', kid)
      .executeTakeFirst(),
  );
}

function forgetBluesky() {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx.deleteFrom('provider_apps').where('provider', '=', 'bluesky').execute(),
  );
}

async function eventsOf(appId: string): Promise<unknown[]> {
  const rows = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('security_events')
      .select(['kind', 'user_id', 'ip_prefix', 'detail'])
      .where(sql<boolean>`detail->>'provider_app_id' = ${appId}`)
      .orderBy('occurred_at')
      .orderBy('kind')
      .execute(),
  );
  for (const row of rows) expect(row).toMatchObject({ user_id: null, ip_prefix: null });
  return rows.map(({ kind, detail }) => [kind, detail]);
}

beforeAll(async () => {
  test = await startTestDatabase();
  kek = randomBytes(32);
  fixture = await startPublishFixture(test, 'ws-keys', createKeyring(new Map([[1, kek]])));
});

afterAll(async () => {
  await fixture?.stop();
  await test?.stop();
});

describe('provider app keys CLI', () => {
  it('registers Bluesky with an active key whose private half signs for the published public half', async () => {
    await forgetBluesky();
    const appId = await ok('provider-app', 'register', 'bluesky');
    expect((await cli('provider-app', 'register', 'bluesky')).code).toBe(1);
    const app = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('provider_apps')
        .select(['provider', 'instance_host', 'client_id', 'client_secret_ciphertext'])
        .where('id', '=', appId)
        .executeTakeFirstOrThrow(),
    );
    expect(app).toEqual({
      provider: 'bluesky',
      instance_host: '',
      client_id: `${PUBLIC_URL}/oauth/bluesky/oauth-client-metadata.json`,
      client_secret_ciphertext: null,
    });

    const { active, published: all } = await keys(appId);
    if (active === null) throw new Error('no active key');
    const { kid } = active;
    const of = { provider_app_id: appId };
    expect(await eventsOf(appId)).toEqual([
      ['cli.provider_app_registered', { ...of, provider: 'bluesky', client_id: app.client_id }],
      ['cli.signing_key_created', { ...of, kid, status: 'active' }],
    ]);
    const [published, ...others] = all;
    if (published === undefined) throw new Error('no published key');
    expect(others).toEqual([]);
    expect(published).not.toHaveProperty('d');
    expect(published).toMatchObject({ kty: 'EC', crv: 'P-256', kid, alg: 'ES256', use: 'sig' });
    const jws = await new CompactSign(new TextEncoder().encode('assertion'))
      .setProtectedHeader({ alg: 'ES256', kid })
      .sign(await importJWK(active.privateJwk, 'ES256'));
    const verified = await compactVerify(jws, await importJWK(published, 'ES256'));
    expect(new TextDecoder().decode(verified.payload)).toBe('assertion');
  });

  it('refuses to delete a key while a credential is bound to it', async () => {
    const appId = await fixture.createApp('fake-delete');
    const oldKid = await ok('provider-app', 'key', 'create', appId);
    await ok('provider-app', 'key', 'activate', appId, oldKid);
    const old = await keyRow(appId, oldKid);
    const accountId = await fixture.connectAccount(appId, { clientKeyId: old?.id ?? '' });
    const newKid = await ok('provider-app', 'key', 'create', appId);
    await ok('provider-app', 'key', 'activate', appId, newKid);
    expect(await keyRow(appId, oldKid)).toMatchObject({ status: 'retiring' });

    const tooSoon = await cli('provider-app', 'key', 'delete', appId, oldKid);
    expect(tooSoon.code).toBe(1);
    expect(output.at(-1)).toContain('retired less than 10 minutes ago');
    await fixture.owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await trx
        .updateTable('provider_app_keys')
        .set({ updated_at: sql<Date>`now() - interval '11 minutes'` })
        .where('kid', '=', oldKid)
        .execute();
    });

    const refused = await cli('provider-app', 'key', 'delete', appId, oldKid);
    expect(refused.code).toBe(1);
    expect(output.at(-1)).toContain('still signs for the credentials of channels');
    expect(await keyRow(appId, oldKid)).toMatchObject({ status: 'retiring' });

    await fixture.owner.withActor(SYSTEM, (trx) =>
      trx.deleteFrom('account_credentials').where('social_account_id', '=', accountId).execute(),
    );
    await ok('provider-app', 'key', 'delete', appId, oldKid);
    expect(await keyRow(appId, oldKid)).toBeUndefined();
    const of = { provider_app_id: appId };
    expect(await eventsOf(appId)).toEqual([
      ['cli.signing_key_created', { ...of, kid: oldKid, status: 'next' }],
      ['cli.signing_key_activated', { ...of, kid: oldKid, retired_kid: null }],
      ['cli.signing_key_created', { ...of, kid: newKid, status: 'next' }],
      ['cli.signing_key_activated', { ...of, kid: newKid, retired_kid: oldKid }],
      ['cli.signing_key_deleted', { ...of, kid: oldKid }],
    ]);
  });

  it('never prints, logs or publishes the private key', async () => {
    const appId = await fixture.createApp('fake-secret');
    const kids = [
      await ok('provider-app', 'key', 'create', appId),
      await ok('provider-app', 'key', 'create', appId),
    ];
    for (const kid of kids) await ok('provider-app', 'key', 'activate', appId, kid);
    const listing = await ok('provider-app', 'key', 'list', appId);
    expect(listing.split('\n').map((line) => line.split('\t').slice(0, 2))).toEqual([
      [kids[0], 'retiring'],
      [kids[1], 'active'],
    ]);

    const rows = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('provider_app_keys')
        .select(['id', 'public_jwk'])
        .where('provider_app_id', '=', appId)
        .execute(),
    );
    const loaded = await keys(appId);
    expect(output.join('').length).toBeGreaterThan(0);
    for (const row of rows) {
      const d = loaded.byId(row.id)?.privateJwk.d;
      expect(typeof d).toBe('string');
      for (const haystack of [JSON.stringify(row.public_jwk), ...output]) {
        expect(haystack).not.toContain(d);
      }
    }
  });

  it.each([
    ['discord', '1234567890123456789', 'a discord app is already registered'],
    ['facebook', '1234567890123456', 'a facebook app is already registered'],
    ['instagram', '990011223344', 'an instagram app is already registered'],
    ['linkedin', '86abcdef123xyz', 'a linkedin app is already registered'],
    ['pinterest', '1234567', 'a pinterest app is already registered'],
    ['threads', '1122334455667788', 'a threads app is already registered'],
    ['x_com', 'M1M5R3BMVy13QmpScXkzTUt5OE46MTpjaQ', 'an x_com app is already registered'],
    [
      'youtube',
      '123456789012-abcdef0123456789.apps.googleusercontent.com',
      'a youtube app is already registered',
    ],
  ])(
    'registers %s with its secret sealed from stdin, never echoed',
    async (provider, clientId, refusal) => {
      const secret = `${provider}-secret-${randomBytes(12).toString('hex')}`;
      const before = output.length;
      const register = ['provider-app', 'register', provider, '--client-id', clientId];
      const first = await cliWithStdin(`${secret}\n`, ...register);
      expect(first.code).toBe(0);
      const appId = first.stdout;
      expect((await cliWithStdin(secret, ...register)).code).toBe(1);
      expect(output.at(-1)).toContain(refusal);

      const row = await fixture.owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('provider_apps')
          .select(['provider', 'instance_host', 'client_id', 'client_secret_ciphertext'])
          .where('id', '=', appId)
          .executeTakeFirstOrThrow(),
      );
      expect(row).toMatchObject({ provider, instance_host: '', client_id: clientId });
      expect(row.client_secret_ciphertext?.toString('utf8')).not.toContain(secret);
      const loaded = await fixture.brokerDb.withActor(SYSTEM, (trx) =>
        loadProviderApp(trx, fixture.keyring, { id: appId }, { publicBaseUrl: PUBLIC_URL }),
      );
      expect(loaded?.app.clientSecret).toBe(secret);
      const detail = { provider_app_id: appId, provider, client_id: clientId };
      expect(await eventsOf(appId)).toEqual([['cli.provider_app_registered', detail]]);
      const printed = output.slice(before);
      expect(printed.join('').length).toBeGreaterThan(0);
      for (const text of printed) expect(text).not.toContain(secret);
    },
  );

  it('registers discord_bot with the client secret and bot token sealed apart, never echoed', async () => {
    const secret = `CANARY_bot_secret_${randomBytes(12).toString('hex')}`;
    const token = `CANARY_bot_token_${randomBytes(12).toString('hex')}`;
    const before = output.length;
    const register = [
      'provider-app',
      'register',
      'discord_bot',
      '--client-id',
      '1234567890123456789',
    ];
    expect((await cliWithStdin(`${secret}\n`, ...register)).code).not.toBe(0);
    expect(output.at(-1)).toContain('the client secret and the bot token on stdin, one per line');
    const first = await cliWithStdin(`${secret}\n${token}\n`, ...register);
    expect(first.code).toBe(0);
    const appId = first.stdout;

    const row = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('provider_apps')
        .select(['client_secret_ciphertext', 'bot_token_ciphertext', 'bot_token_kek_version'])
        .where('id', '=', appId)
        .executeTakeFirstOrThrow(),
    );
    expect(row.bot_token_kek_version).toBe(1);
    expect(row.bot_token_ciphertext?.toString('utf8')).not.toContain(token);
    expect(row.bot_token_ciphertext?.equals(row.client_secret_ciphertext ?? Buffer.alloc(0))).toBe(
      false,
    );
    const loaded = await fixture.brokerDb.withActor(SYSTEM, (trx) =>
      loadProviderApp(trx, fixture.keyring, { id: appId }, { publicBaseUrl: PUBLIC_URL }),
    );
    expect(loaded?.app).toMatchObject({ clientSecret: secret, botToken: token });
    for (const text of output.slice(before)) {
      expect(text).not.toContain(secret);
      expect(text).not.toContain(token);
    }

    const partial = fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('provider_apps')
        .set({ bot_token_nonce: null })
        .where('id', '=', appId)
        .execute(),
    );
    await expect(partial).rejects.toThrow(/ck_provider_apps_bot_token/);
  });

  it('replaces the secret of the app that --client-id names', async () => {
    const named = await fixture.createApp('fake-secret-client', 'tiktok');
    const replace = ['provider-app', 'replace-secret', 'tiktok', '--client-id'];
    expect((await cliWithStdin('CANARY_new', ...replace, 'fake-other-client')).code).toBe(1);
    expect(output.at(-1)).toContain('no such tiktok app is registered on this server');
    const replaced = await cliWithStdin('CANARY_new', ...replace, 'fake-secret-client');
    expect(replaced).toEqual({ code: 0, stdout: named });
    await ok('provider-app', 'remove', 'tiktok', '--client-id', 'fake-secret-client');
  });

  it('removes the app that --client-id names, and says so when there is none', async () => {
    const named = await fixture.createApp('fake-remove-client', 'facebook');
    const remove = ['provider-app', 'remove', 'facebook', '--client-id'];
    expect((await cli(...remove, 'fake-other-client')).code).toBe(1);
    expect(output.at(-1)).toContain('no such facebook app is registered on this server');
    expect(await ok(...remove, 'fake-remove-client')).toBe(named);
  });

  it("sets the review state of a provider's active app, and refuses a provider without one", async () => {
    expect((await cli('provider-app', 'review', 'tiktok', 'approved')).code).not.toBe(0);
    expect(output.at(-1)).toContain('no active tiktok app is registered on this server');
    const reviewed = 'fake_review';
    const registered = await fixture.createApp('fake-review-client', reviewed);
    expect((await cli('provider-app', 'review', reviewed, 'audited')).code).not.toBe(0);
    expect(output.at(-1)).toContain('the review state must be');
    const appId = await ok('provider-app', 'review', reviewed, 'approved');
    expect(appId).toBe(registered);
    const row = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('provider_apps')
        .select(['provider', 'review_state'])
        .where('id', '=', appId)
        .executeTakeFirstOrThrow(),
    );
    expect(row).toEqual({ provider: reviewed, review_state: 'approved' });
    const detail = { provider_app_id: appId, provider: reviewed, review_state: 'approved' };
    expect(await eventsOf(appId)).toEqual([['cli.provider_app_review_set', detail]]);
  });

  it('leaves an event when an app gets a new secret or is removed', async () => {
    const provider = 'tiktok';
    const clientId = 'aw1234567890abcdef';
    const secret = `CANARY_${randomBytes(12).toString('hex')}`;
    const register = ['provider-app', 'register', provider, '--client-id', clientId];
    const { stdout: appId } = await cliWithStdin('CANARY_first', ...register);
    expect((await cliWithStdin(secret, 'provider-app', 'replace-secret', provider)).code).toBe(0);
    await ok('provider-app', 'remove', provider);
    expect((await cli('provider-app', 'remove', provider)).code).toBe(1);
    const events = await eventsOf(appId);
    const app = { provider_app_id: appId, provider };
    expect(events).toEqual([
      ['cli.provider_app_registered', { ...app, client_id: clientId }],
      ['cli.provider_app_secret_replaced', app],
      ['cli.provider_app_removed', { ...app, client_id: clientId }],
    ]);
    expect(JSON.stringify(events)).not.toContain('CANARY');
  });

  it('names what register did to a Bluesky app that is there already', async () => {
    await forgetBluesky();
    const appId = await fixture.owner.withActor(SYSTEM, async (trx) => {
      const row = await trx
        .insertInto('provider_apps')
        .values({
          provider: 'bluesky',
          client_id: `${PUBLIC_URL}/oauth/bluesky/oauth-client-metadata.json`,
        })
        .returning('id')
        .executeTakeFirstOrThrow();
      return row.id;
    });
    const kid = await ok('provider-app', 'key', 'create', appId);
    await ok('provider-app', 'register', 'bluesky');
    await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('provider_apps')
        .set({ status: 'misconfigured' })
        .where('id', '=', appId)
        .execute(),
    );
    await ok('provider-app', 'register', 'bluesky');
    expect((await cli('provider-app', 'register', 'bluesky')).code).toBe(1);
    const of = { provider_app_id: appId };
    expect(await eventsOf(appId)).toEqual([
      ['cli.signing_key_created', { ...of, kid, status: 'next' }],
      ['cli.signing_key_activated', { ...of, kid, retired_kid: null }],
      ['cli.provider_app_restored', { ...of, provider: 'bluesky' }],
    ]);
  });
});
