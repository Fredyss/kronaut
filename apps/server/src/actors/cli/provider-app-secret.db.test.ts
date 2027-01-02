import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { flagApp } from '../../broker-steps/refresh/incidents.ts';
import { loadProviderApp } from '../../infrastructure/credentials/credential-store.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { CommandError } from './errors.ts';
import { replaceAppSecret } from './provider-app-secret.ts';
import { registerSecretApp } from './provider-apps.ts';

const SYSTEM: Actor = { kind: 'system' };
const PUBLIC_URL = new URL('https://kronaut.example.test');
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));

let test: TestDatabase;
let fixture: PublishFixture;
let operator: Database;

function deps() {
  return { db: operator, keyring, logger: pino({ level: 'silent' }) };
}

async function secrets(id: string) {
  const loaded = await fixture.brokerDb.withActor(SYSTEM, (trx) =>
    loadProviderApp(trx, keyring, { id }, { publicBaseUrl: PUBLIC_URL.toString() }),
  );
  return { clientSecret: loaded?.app.clientSecret, botToken: loaded?.app.botToken };
}

async function status(id: string): Promise<string> {
  const row = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('provider_apps').select('status').where('id', '=', id).executeTakeFirstOrThrow(),
  );
  return row.status;
}

async function setStatus(id: string, next: 'active' | 'misconfigured' | 'disabled'): Promise<void> {
  const changed = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('provider_apps')
      .set({ status: next })
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst(),
  );
  expect(changed?.id).toBe(id);
}

async function openIncidents(id: string): Promise<number> {
  const rows = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('provider_app_incidents')
      .select('id')
      .where('provider_app_id', '=', id)
      .where('resolved_at', 'is', null)
      .execute(),
  );
  return rows.length;
}

function flag(providerAppId: string): Promise<void> {
  const { workspaceId } = fixture;
  return fixture.brokerDb.withTenant(workspaceId, SYSTEM, (trx) =>
    flagApp(trx, { workspaceId, providerAppId, code: 'invalid_client' }),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-secret', keyring);
  operator = createDatabase({ connectionString: test.operatorUrl });
});

afterAll(async () => {
  await operator?.destroy();
  await fixture?.stop();
  await test?.stop();
});

describe('provider-app replace-secret', () => {
  it('replaces the secret of an active app, which register refuses', async () => {
    const id = await registerSecretApp(deps(), 'pinterest', '111', 'CANARY_wrong');
    await expect(registerSecretApp(deps(), 'pinterest', '111', 'CANARY_right')).rejects.toThrow(
      CommandError,
    );
    expect(await replaceAppSecret(deps(), 'pinterest', { clientSecret: 'CANARY_right' })).toBe(id);
    expect(await secrets(id)).toEqual({ clientSecret: 'CANARY_right', botToken: undefined });
    expect(await status(id)).toBe('active');
  });

  it('brings back an app that needs fixing and closes its incident', async () => {
    const id = await registerSecretApp(deps(), 'threads', '222', 'CANARY_expired');
    await flag(id);
    expect([await status(id), await openIncidents(id)]).toEqual(['misconfigured', 1]);
    await expect(registerSecretApp(deps(), 'threads', '222', 'CANARY_new')).rejects.toThrow(
      CommandError,
    );
    expect(await replaceAppSecret(deps(), 'threads', { clientSecret: 'CANARY_new' })).toBe(id);
    expect([await status(id), await openIncidents(id)]).toEqual(['active', 0]);
    expect((await secrets(id)).clientSecret).toBe('CANARY_new');
  });

  it('replaces both secrets of the Discord bot', async () => {
    const old = { clientSecret: 'CANARY_secret_1', botToken: 'CANARY_token_1' };
    const next = { clientSecret: 'CANARY_secret_2', botToken: 'CANARY_token_2' };
    const id = await registerSecretApp(deps(), 'discord_bot', '333', old);
    await replaceAppSecret(deps(), 'discord_bot', next);
    expect(await secrets(id)).toEqual(next);
  });

  it('refuses to guess between two apps, lists them, and changes the one a client id names', async () => {
    const broken = await registerSecretApp(deps(), 'linkedin', 'old', 'CANARY_old');
    await setStatus(broken, 'misconfigured');
    const active = await registerSecretApp(deps(), 'linkedin', 'new', 'CANARY_wrong');
    const next = { clientSecret: 'CANARY_right' };
    await expect(replaceAppSecret(deps(), 'linkedin', next)).rejects.toThrow(
      'more than one linkedin app: old (misconfigured), new (active).',
    );
    await expect(replaceAppSecret(deps(), 'linkedin', next, 'none')).rejects.toThrow(
      'no such linkedin app',
    );
    expect((await secrets(active)).clientSecret).toBe('CANARY_wrong');
    expect(await replaceAppSecret(deps(), 'linkedin', next, 'new')).toBe(active);
    expect((await secrets(active)).clientSecret).toBe('CANARY_right');
    expect((await secrets(broken)).clientSecret).toBe('CANARY_old');
    expect(await status(broken)).toBe('misconfigured');
  });

  it('refuses to bring back an app beside an active one, and does it once that one is gone', async () => {
    const broken = await registerSecretApp(deps(), 'facebook', 'old', 'CANARY_old');
    await setStatus(broken, 'misconfigured');
    const active = await registerSecretApp(deps(), 'facebook', 'new', 'CANARY_new');
    const next = { clientSecret: 'CANARY_right' };
    await expect(replaceAppSecret(deps(), 'facebook', next, 'old')).rejects.toThrow(
      'the facebook app new is active',
    );
    expect([await status(broken), (await secrets(broken)).clientSecret]).toEqual([
      'misconfigured',
      'CANARY_old',
    ]);
    await setStatus(broken, 'disabled');
    await expect(replaceAppSecret(deps(), 'facebook', next, 'old')).rejects.toThrow(
      'the facebook app new is active',
    );
    await setStatus(broken, 'misconfigured');
    await setStatus(active, 'disabled');
    expect(await replaceAppSecret(deps(), 'facebook', next)).toBe(broken);
    expect(await status(broken)).toBe('active');
  });

  it('changes the named one of two active apps', async () => {
    const first = await registerSecretApp(deps(), 'tiktok', 'first', 'CANARY_first');
    await setStatus(first, 'misconfigured');
    const second = await registerSecretApp(deps(), 'tiktok', 'second', 'CANARY_second');
    await setStatus(first, 'active');
    const next = { clientSecret: 'CANARY_right' };
    expect(await replaceAppSecret(deps(), 'tiktok', next, 'second')).toBe(second);
    expect((await secrets(second)).clientSecret).toBe('CANARY_right');
    expect((await secrets(first)).clientSecret).toBe('CANARY_first');
  });

  it('refuses a provider with only a disabled app', async () => {
    const id = await registerSecretApp(deps(), 'youtube', '444', 'CANARY_old');
    await setStatus(id, 'disabled');
    const next = { clientSecret: 'CANARY_new' };
    await expect(replaceAppSecret(deps(), 'youtube', next)).rejects.toThrow(
      'no active youtube app',
    );
    await expect(replaceAppSecret(deps(), 'youtube', next, '444')).rejects.toThrow(
      'the youtube app 444 is turned off',
    );
    expect(await status(id)).toBe('disabled');
  });

  it("never touches a workspace's own app", async () => {
    const id = await registerSecretApp(deps(), 'x_com', 'own-app', 'CANARY_own');
    const moved = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('provider_apps')
        .set({ workspace_id: fixture.workspaceId })
        .where('id', '=', id)
        .returning('id')
        .executeTakeFirst(),
    );
    expect(moved?.id).toBe(id);
    await expect(replaceAppSecret(deps(), 'x_com', { clientSecret: 'CANARY_new' })).rejects.toThrow(
      CommandError,
    );
    await expect(registerSecretApp(deps(), 'x_com', 'own-app', 'CANARY_new')).rejects.toThrow(
      CommandError,
    );
  });
});
