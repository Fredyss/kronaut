import { randomBytes } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { flagApp } from '../../broker-steps/refresh/incidents.ts';
import { loadSigningKeys } from '../../infrastructure/credentials/signing-keys.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { CommandError } from './errors.ts';
import { activateKey, createKey, registerMetadataApp } from './provider-apps.ts';

const SYSTEM: Actor = { kind: 'system' };
const HERE = 'https://kronaut.example.test';
const ELSEWHERE = 'https://old.example.test';
const keyring = createKeyring(new Map([[1, randomBytes(32)]]));

let test: TestDatabase;
let fixture: PublishFixture;
let operator: Database;

function deps() {
  return { db: operator, keyring, logger: pino({ level: 'silent' }) };
}

function register(publicUrl = HERE): Promise<string> {
  return registerMetadataApp(deps(), 'bluesky', new URL(publicUrl));
}

function appWithoutKey(address = HERE, status: 'active' | 'disabled' = 'active'): Promise<string> {
  return fixture.owner.withActor(SYSTEM, async (trx) => {
    const row = await trx
      .insertInto('provider_apps')
      .values({
        provider: 'bluesky',
        client_id: `${address}/oauth/bluesky/oauth-client-metadata.json`,
        status,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return row.id;
  });
}

function flag(providerAppId: string): Promise<void> {
  const { workspaceId } = fixture;
  return fixture.brokerDb.withTenant(workspaceId, SYSTEM, (trx) =>
    flagApp(trx, { workspaceId, providerAppId, code: 'invalid_client' }),
  );
}

async function state(id: string) {
  return await fixture.owner.withActor(SYSTEM, async (trx) => {
    const app = await trx
      .selectFrom('provider_apps')
      .select('status')
      .where('id', '=', id)
      .executeTakeFirstOrThrow();
    const incidents = await trx
      .selectFrom('provider_app_incidents')
      .select('id')
      .where('provider_app_id', '=', id)
      .where('resolved_at', 'is', null)
      .execute();
    const keys = await loadSigningKeys(trx, keyring, id);
    return {
      status: app.status,
      incidents: incidents.length,
      active: keys.active?.kid,
      published: keys.published.length,
    };
  });
}

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-bluesky', keyring);
  operator = createDatabase({ connectionString: test.operatorUrl });
});

beforeEach(async () => {
  await fixture.owner.withActor(SYSTEM, async (trx) => {
    const apps = trx.selectFrom('provider_apps').select('id').where('provider', '=', 'bluesky');
    await trx.deleteFrom('provider_app_incidents').where('provider_app_id', 'in', apps).execute();
    await trx.deleteFrom('provider_app_keys').where('provider_app_id', 'in', apps).execute();
    await trx.deleteFrom('provider_apps').where('provider', '=', 'bluesky').execute();
  });
});

afterAll(async () => {
  await operator?.destroy();
  await fixture?.stop();
  await test?.stop();
});

describe('provider-app register bluesky', () => {
  it('creates the app with one active key, then refuses', async () => {
    const id = await register();
    const ready = await state(id);
    expect(ready).toEqual({
      status: 'active',
      incidents: 0,
      active: expect.any(String),
      published: 1,
    });
    await expect(register()).rejects.toThrow(CommandError);
    expect(await state(id)).toEqual(ready);
  });

  it('gives an app without a key its active key', async () => {
    const id = await appWithoutKey();
    expect((await state(id)).active).toBeUndefined();
    expect(await register()).toBe(id);
    expect(await state(id)).toMatchObject({ active: expect.any(String), published: 1 });
  });

  it('activates the newest key that waits, instead of adding one', async () => {
    const id = await appWithoutKey();
    await createKey(deps(), id);
    const newest = await createKey(deps(), id);
    expect(await register()).toBe(id);
    expect(await state(id)).toMatchObject({ active: newest, published: 2 });
  });

  it('brings back an app that needs fixing and keeps its active key', async () => {
    const id = await register();
    const { active } = await state(id);
    await flag(id);
    expect(await state(id)).toMatchObject({ status: 'misconfigured', incidents: 1 });
    expect(await register()).toBe(id);
    expect(await state(id)).toEqual({ status: 'active', incidents: 0, active, published: 1 });
  });

  it('adds the missing key to an app that needs fixing', async () => {
    const id = await appWithoutKey();
    await flag(id);
    expect(await register()).toBe(id);
    expect(await state(id)).toMatchObject({ status: 'active', active: expect.any(String) });
  });

  it('refuses an app that is turned off', async () => {
    const id = await appWithoutKey(HERE, 'disabled');
    await expect(register()).rejects.toThrow(CommandError);
    expect(await state(id)).toMatchObject({ status: 'disabled', published: 0 });
  });

  it('refuses while the app has another address', async () => {
    const id = await appWithoutKey(ELSEWHERE);
    await flag(id);
    await expect(register()).rejects.toThrow(CommandError);
    expect(await state(id)).toMatchObject({ status: 'misconfigured', published: 0 });
  });

  it('refuses while there is more than one app', async () => {
    const here = await appWithoutKey();
    await flag(here);
    const other = await appWithoutKey(ELSEWHERE);
    await activateKey(deps(), other, await createKey(deps(), other));
    await expect(register()).rejects.toThrow(CommandError);
    expect(await state(here)).toMatchObject({ status: 'misconfigured', published: 0 });
  });
});
