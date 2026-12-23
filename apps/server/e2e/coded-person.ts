import { randomBytes } from 'node:crypto';
import { type Keyring, keyringFromEnv } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { createOwner, type UserCommandDeps } from '../src/actors/cli/users.ts';
import type { Env } from '../src/base/config/config.ts';
import { hashPassword } from '../src/identity/auth/password.ts';
import { addTestFactor } from '../src/identity/auth/second-factor/testing.ts';
import { CODED_PERSON, TIME_ZONE } from './env.ts';

export interface CodedSecrets {
  readonly password: string;
  readonly totpSeed: string;
}

async function setPassword(owner: Database, userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  await owner.withActor({ kind: 'cli' }, (trx) =>
    trx.updateTable('users').set({ password_hash: hash }).where('id', '=', userId).execute(),
  );
}

export async function seedCodedPerson(
  deps: UserCommandDeps,
  ownerUrl: string,
  env: Env,
): Promise<CodedSecrets> {
  const keyring: Keyring = keyringFromEnv(env);
  const password = randomBytes(18).toString('base64url');
  const { userId } = await createOwner(deps, { ...CODED_PERSON, timezone: TIME_ZONE });
  const owner = createDatabase({ connectionString: ownerUrl });
  try {
    await setPassword(owner, userId, password);
    const { seed } = await addTestFactor(owner, keyring, userId);
    return { password, totpSeed: seed.toString('base64') };
  } finally {
    await owner.destroy();
  }
}
