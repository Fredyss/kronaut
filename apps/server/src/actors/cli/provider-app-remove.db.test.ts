import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { flagApp } from '../../broker-steps/refresh/incidents.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { CommandError } from './errors.ts';
import { removeApp } from './provider-app-remove.ts';
import { registerMetadataApp, registerSecretApp } from './provider-apps.ts';

const SYSTEM: Actor = { kind: 'system' };
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));

let test: TestDatabase;
let fixture: PublishFixture;
let operator: Database;

function deps() {
  return { db: operator, keyring, logger: pino({ level: 'silent' }) };
}

function apps(provider: string) {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('provider_apps')
      .select(['id', 'client_id', 'status'])
      .where('provider', '=', provider)
      .orderBy('created_at')
      .execute(),
  );
}

async function leftovers(appId: string): Promise<number> {
  return await fixture.owner.withActor(SYSTEM, async (trx) => {
    const keys = await trx
      .selectFrom('provider_app_keys')
      .select('id')
      .where('provider_app_id', '=', appId)
      .execute();
    const incidents = await trx
      .selectFrom('provider_app_incidents')
      .select('id')
      .where('provider_app_id', '=', appId)
      .execute();
    return keys.length + incidents.length;
  });
}

async function change(
  id: string,
  next: { status: 'active' | 'misconfigured' | 'disabled' } | { workspace_id: string },
): Promise<void> {
  const changed = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('provider_apps')
      .set(next)
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst(),
  );
  expect(changed?.id).toBe(id);
}

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-remove', keyring);
  operator = createDatabase({ connectionString: test.operatorUrl });
});

afterAll(async () => {
  await operator?.destroy();
  await fixture?.stop();
  await test?.stop();
});

describe('provider-app remove', () => {
  it('lets an app with a wrong client id be registered again with the right one', async () => {
    const wrong = await registerSecretApp(deps(), 'threads', '999', 'CANARY_secret');
    await expect(registerSecretApp(deps(), 'threads', '222', 'CANARY_secret')).rejects.toThrow(
      CommandError,
    );
    expect(await removeApp(deps(), 'threads')).toBe(wrong);
    const right = await registerSecretApp(deps(), 'threads', '222', 'CANARY_secret');
    expect(await apps('threads')).toEqual([{ id: right, client_id: '222', status: 'active' }]);
  });

  it('refuses while a channel refers to the app, and changes nothing', async () => {
    const id = await registerSecretApp(deps(), 'linkedin', 'used', 'CANARY_secret');
    await fixture.connectAccount(id, { provider: 'linkedin' });
    const before = await apps('linkedin');
    const refused = removeApp(deps(), 'linkedin');
    await expect(refused).rejects.toThrow('a channel belongs to the linkedin app used,');
    expect(await apps('linkedin')).toEqual(before);
  });

  it('removes a Bluesky app with its keys and incidents, so it can move to a new address', async () => {
    const id = await registerMetadataApp(deps(), 'bluesky', new URL('https://old.example.test'));
    const { workspaceId } = fixture;
    await fixture.brokerDb.withTenant(workspaceId, SYSTEM, (trx) =>
      flagApp(trx, { workspaceId, providerAppId: id, code: 'invalid_client' }),
    );
    expect(await leftovers(id)).toBe(2);
    expect(await removeApp(deps(), 'bluesky')).toBe(id);
    expect(await leftovers(id)).toBe(0);
    const moved = await registerMetadataApp(deps(), 'bluesky', new URL('https://new.example.test'));
    expect((await apps('bluesky')).map((app) => app.id)).toEqual([moved]);
  });

  it('refuses to guess between two apps, lists them, and removes the one a client id names', async () => {
    const old = await registerSecretApp(deps(), 'pinterest', '1', 'CANARY_secret');
    await change(old, { status: 'misconfigured' });
    const good = await registerSecretApp(deps(), 'pinterest', '2', 'CANARY_secret');
    const before = await apps('pinterest');
    await expect(removeApp(deps(), 'pinterest')).rejects.toThrow(
      'more than one pinterest app: 1 (misconfigured), 2 (active).',
    );
    await expect(removeApp(deps(), 'pinterest', '3')).rejects.toThrow('no such pinterest app');
    expect(await apps('pinterest')).toEqual(before);
    expect(await removeApp(deps(), 'pinterest', '1')).toBe(old);
    expect((await apps('pinterest')).map((app) => app.id)).toEqual([good]);
    expect(await removeApp(deps(), 'pinterest')).toBe(good);
    await expect(removeApp(deps(), 'pinterest')).rejects.toThrow('no such pinterest app');
  });

  it.each(['misconfigured', 'disabled'] as const)(
    'removes an only app that is %s',
    async (status) => {
      const id = await registerSecretApp(deps(), 'tiktok', status, 'CANARY_secret');
      await change(id, { status });
      expect(await removeApp(deps(), 'tiktok')).toBe(id);
    },
  );

  it('removes the app a client id names, beside one that has channels', async () => {
    const old = await registerSecretApp(deps(), 'facebook', '111', 'CANARY_secret');
    await change(old, { status: 'misconfigured' });
    const used = await registerSecretApp(deps(), 'facebook', '222', 'CANARY_secret');
    await fixture.connectAccount(used, { provider: 'facebook' });
    await expect(removeApp(deps(), 'facebook', '222')).rejects.toThrow('the facebook app 222,');
    expect(await removeApp(deps(), 'facebook', '111')).toBe(old);
    expect((await apps('facebook')).map((app) => app.id)).toEqual([used]);
  });

  it('is what register names for the app in the way, with replace-secret unless that app is off', async () => {
    const id = await registerSecretApp(deps(), 'youtube', '1', 'CANARY_secret');
    await change(id, { status: 'misconfigured' });
    const broken = registerSecretApp(deps(), 'youtube', '1', 'CANARY_secret');
    await expect(broken).rejects.toThrow('provider-app remove youtube --client-id 1 first');
    await expect(broken).rejects.toThrow('provider-app replace-secret youtube --client-id 1,');
    await change(id, { status: 'disabled' });
    await expect(registerSecretApp(deps(), 'youtube', '1', 'CANARY_secret')).rejects.toThrow(
      'the youtube app 1 is turned off; to register it again, run provider-app remove youtube --client-id 1 first',
    );
  });

  it('is not what register advises for an app beside an active one, which it names instead', async () => {
    const old = await registerSecretApp(deps(), 'instagram', '1', 'CANARY_secret');
    await change(old, { status: 'misconfigured' });
    await registerSecretApp(deps(), 'instagram', '2', 'CANARY_secret');
    for (const status of ['misconfigured', 'disabled'] as const) {
      await change(old, { status });
      await expect(registerSecretApp(deps(), 'instagram', '1', 'CANARY_secret')).rejects.toThrow(
        'the instagram app 2 is active, and with a second active app nobody could connect',
      );
    }
    await change(old, { status: 'active' });
    await expect(registerSecretApp(deps(), 'instagram', '2', 'CANARY_secret')).rejects.toThrow(
      'provider-app replace-secret instagram --client-id 2,',
    );
  });

  it("never touches a workspace's own app", async () => {
    const id = await registerSecretApp(deps(), 'x_com', 'own-app', 'CANARY_secret');
    await change(id, { workspace_id: fixture.workspaceId });
    await expect(removeApp(deps(), 'x_com')).rejects.toThrow(CommandError);
    expect((await apps('x_com')).map((app) => app.id)).toEqual([id]);
  });
});
