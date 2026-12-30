import { randomBytes } from 'node:crypto';
import { keyringFromEnv } from '@kronaut/credentials';
import { createDatabase } from '@kronaut/db';
import type { TestDatabase } from '@kronaut/db/testing';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { persistConnection } from '../src/access/channels/connect.ts';
import { registerMetadataApp } from '../src/actors/cli/provider-apps.ts';
import { createOwner } from '../src/actors/cli/users.ts';
import type { Env } from '../src/base/config/env.ts';
import { purposeKey } from '../src/base/crypto/crypto.ts';
import { type CodedSecrets, seedCodedPerson } from './coded-person.ts';
import { CHANNEL, NEWCOMER, OWNER, TIME_ZONE } from './env.ts';
import { type KeyedSecrets, seedKeyedPerson } from './keyed-person.ts';

export interface SeedInput {
  readonly test: TestDatabase;
  readonly secret: Uint8Array;
  readonly publicUrl: URL;
  readonly env: Env;
  readonly logger: Logger;
}

export interface Seeded {
  readonly setupLink: string;
  readonly newcomerLink: string;
  readonly coded: CodedSecrets;
  readonly keyed: KeyedSecrets;
}

export async function seed({ test, secret, publicUrl, env, logger }: SeedInput): Promise<Seeded> {
  const db = createDatabase({ connectionString: test.appUrl });
  const operator = createDatabase({ connectionString: test.operatorUrl });
  try {
    const resetKey = purposeKey(secret, 'reset-token/v1');
    const users = { db, resetKey, publicUrl, now: Temporal.Now.instant(), logger };
    const owner = await createOwner(users, { ...OWNER, timezone: TIME_ZONE });
    const keyring = keyringFromEnv(env);
    const deps = { db: operator, keyring, logger };
    const providerAppId = await registerMetadataApp(deps, 'bluesky', publicUrl);
    await db.withTenant(owner.workspaceId, { kind: 'user', id: owner.userId }, (trx) =>
      persistConnection(trx, keyring, {
        workspaceId: owner.workspaceId,
        userId: owner.userId,
        provider: 'bluesky',
        providerAppId,
        clientKeyId: null,
        credentialKind: 'oauth',
        requestId: 'e2e-seed',
        account: {
          providerAccountId: `did:plc:${randomBytes(12).toString('hex')}`,
          accountKind: 'profile',
          handle: CHANNEL.handle,
          displayName: CHANNEL.displayName,
          credentials: { accessToken: randomBytes(16).toString('hex') },
          grantedScopes: [],
        },
      }),
    );
    const coded = await seedCodedPerson(users, test.ownerUrl, env);
    const keyed = await seedKeyedPerson(users, test.ownerUrl, env);
    const newcomer = await createOwner(users, { ...NEWCOMER, timezone: TIME_ZONE });
    return { setupLink: owner.link, newcomerLink: newcomer.link, coded, keyed };
  } finally {
    await operator.destroy();
    await db.destroy();
  }
}
