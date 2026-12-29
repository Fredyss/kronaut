import { randomBytes, randomUUID } from 'node:crypto';
import { createKeyring } from '@kronaut/credentials';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { registerMetadataApp } from '../../../actors/cli/provider-apps.ts';
import { createProviderRegistry } from '../../../base/providers/providers.ts';
import { readyProviders } from './ready-providers.ts';

const CLI: Actor = { kind: 'cli' };
const PUBLIC_URL = new URL('https://kronaut.example.test');
const providers = createProviderRegistry(manifests, runtimes, () => ({}) as HttpClient);

let test: TestDatabase;
let db: Database;
let operator: Database;

function offered(): Promise<ReadonlySet<string>> {
  return db.withTenant(randomUUID(), { kind: 'system' }, (trx) =>
    readyProviders(trx, providers, randomUUID()),
  );
}

beforeAll(async () => {
  test = await startTestDatabase();
  db = createDatabase({ connectionString: test.appUrl });
  operator = createDatabase({ connectionString: test.operatorUrl });
});

afterAll(async () => {
  await operator?.destroy();
  await db?.destroy();
  await test?.stop();
});

describe('readyProviders', () => {
  it('offers Bluesky once its app has a signing key, not before', async () => {
    const address = new URL('/oauth/bluesky/oauth-client-metadata.json', PUBLIC_URL).toString();
    await operator.withActor(CLI, (trx) =>
      trx.insertInto('provider_apps').values({ provider: 'bluesky', client_id: address }).execute(),
    );
    expect((await offered()).has('bluesky')).toBe(false);
    const keyring = createKeyring(new Map([[1, randomBytes(32)]]));
    const deps = { db: operator, keyring, logger: pino({ level: 'silent' }) };
    await registerMetadataApp(deps, 'bluesky', PUBLIC_URL);
    expect((await offered()).has('bluesky')).toBe(true);
  });
});
