import { createDatabase } from '@kronaut/db';
import type { UserCommandDeps } from '../src/actors/cli/users.ts';
import type { Env } from '../src/base/config/env.ts';
import { uuidBytes } from '../src/identity/auth/one-time-tokens/signed-token.ts';
import { addTestPasskey } from '../src/identity/auth/passkeys/testing.ts';
import { type CodedSecrets, seedCodedPerson } from './coded-person.ts';
import { KEYED_PERSON } from './env.ts';

// What Chromium's virtual authenticator needs to hold the passkey.
export interface VirtualPasskey {
  readonly credentialId: string;
  readonly privateKey: string;
  readonly userHandle: string;
  readonly rpId: string;
}

export interface KeyedSecrets extends CodedSecrets {
  readonly passkey: VirtualPasskey;
}

export async function seedKeyedPerson(
  deps: UserCommandDeps,
  ownerUrl: string,
  env: Env,
): Promise<KeyedSecrets> {
  const { userId, ...secrets } = await seedCodedPerson(deps, ownerUrl, env, KEYED_PERSON);
  const rpId = deps.publicUrl.hostname;
  const owner = createDatabase({ connectionString: ownerUrl });
  try {
    const passkey = await addTestPasskey(owner, userId, { rpId, synced: false });
    return {
      ...secrets,
      passkey: {
        credentialId: passkey.credentialId.toString('base64'),
        privateKey: passkey.privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
        userHandle: uuidBytes(userId).toString('base64'),
        rpId,
      },
    };
  } finally {
    await owner.destroy();
  }
}
