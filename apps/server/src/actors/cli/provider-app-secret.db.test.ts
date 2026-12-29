import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadProviderApp } from '../../infrastructure/credentials/credential-store.ts';
import { flagApp } from '../../steps/publish/incidents.ts';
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
  const loaded = await fixture.db.withActor(SYSTEM, (trx) =>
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

async function setStatus(id: string, next: 'misconfigured' | 'disabled'): Promise<void> {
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
  return fixture.db.withTenant(workspaceId, SYSTEM, (trx) =>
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

  it('changes the active app and leaves an older broken one alone', async () => {
    const broken = await registerSecretApp(deps(), 'linkedin', 'old', 'CANARY_old');
    await setStatus(broken, 'misconfigured');
    const active = await registerSecretApp(deps(), 'linkedin', 'new', 'CANARY_wrong');
    expect(await replaceAppSecret(deps(), 'linkedin', { clientSecret: 'CANARY_right' })).toBe(
      active,
    );
    expect(await status(broken)).toBe('misconfigured');
    expect((await secrets(broken)).clientSecret).toBe('CANARY_old');
  });

  it('refuses a provider with only a disabled app', async () => {
    const id = await registerSecretApp(deps(), 'youtube', '444', 'CANARY_old');
    await setStatus(id, 'disabled');
    await expect(
      replaceAppSecret(deps(), 'youtube', { clientSecret: 'CANARY_new' }),
    ).rejects.toThrow(CommandError);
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
