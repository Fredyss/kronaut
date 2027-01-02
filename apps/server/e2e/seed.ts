import { randomBytes } from 'node:crypto';
import { type Keyring, keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import type { TestDatabase } from '@kronaut/db/testing';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { registerMetadataApp } from '../src/actors/cli/provider-apps.ts';
import { createOwner } from '../src/actors/cli/users.ts';
import type { Env } from '../src/base/config/env.ts';
import { purposeKey } from '../src/base/crypto/crypto.ts';
import { saveCredential } from '../src/infrastructure/credentials/credential-store.ts';
import { type CodedSecrets, seedCodedPerson } from './coded-person.ts';
import { CHANNEL, NEWCOMER, OWNER, PASSKEY_NEWCOMER, TIME_ZONE } from './env.ts';
import { type KeyedSecrets, seedKeyedPerson } from './keyed-person.ts';

export interface SeedInput {
  readonly test: TestDatabase;
  readonly secret: Uint8Array;
  readonly publicUrl: URL;
  readonly env: Env;
  readonly logger: Logger;
}

interface ChannelSeed {
  readonly workspaceId: string;
  readonly userId: string;
  readonly providerAppId: string;
}

export interface Seeded {
  readonly setupLink: string;
  readonly newcomerLink: string;
  readonly passkeyNewcomerLink: string;
  readonly coded: CodedSecrets;
  readonly keyed: KeyedSecrets;
}

async function seedChannel(
  db: Database,
  keyring: Keyring,
  { workspaceId, userId, providerAppId }: ChannelSeed,
): Promise<void> {
  await db.withTenant(workspaceId, { kind: 'user', id: userId }, async (trx) => {
    const { id } = await trx
      .insertInto('social_accounts')
      .values({
        workspace_id: workspaceId,
        provider: 'bluesky',
        provider_app_id: providerAppId,
        provider_account_id: `did:plc:${randomBytes(12).toString('hex')}`,
        account_kind: 'profile',
        handle: CHANNEL.handle,
        display_name: CHANNEL.displayName,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await saveCredential(trx, keyring, {
      workspaceId,
      socialAccountId: id,
      kind: 'oauth',
      value: { accessToken: randomBytes(16).toString('hex') },
      grantedScopes: [],
    });
  });
}

export async function seed({ test, secret, publicUrl, env, logger }: SeedInput): Promise<Seeded> {
  const db = createDatabase({ connectionString: test.appUrl });
  const operator = createDatabase({ connectionString: test.operatorUrl });
  const brokerDb = createDatabase({ connectionString: test.brokerUrl });
  try {
    const resetKey = purposeKey(secret, 'reset-token/v1');
    const users = {
      db,
      resetKey,
      publicUrl,
      instanceAdmins: [],
      now: Temporal.Now.instant(),
      logger,
    };
    const owner = await createOwner(users, { ...OWNER, timezone: TIME_ZONE });
    const deps = { db: operator, keyring: keyringFromEnv(env), logger };
    const providerAppId = await registerMetadataApp(deps, 'bluesky', publicUrl);
    await seedChannel(brokerDb, deps.keyring, { ...owner, providerAppId });
    const coded = await seedCodedPerson(users, test.ownerUrl, env);
    const keyed = await seedKeyedPerson(users, test.ownerUrl, env);
    const newcomer = await createOwner(users, { ...NEWCOMER, timezone: TIME_ZONE });
    const passkeyNewcomer = await createOwner(users, { ...PASSKEY_NEWCOMER, timezone: TIME_ZONE });
    return {
      setupLink: owner.link,
      newcomerLink: newcomer.link,
      passkeyNewcomerLink: passkeyNewcomer.link,
      coded,
      keyed,
    };
  } finally {
    await operator.destroy();
    await brokerDb.destroy();
    await db.destroy();
  }
}
