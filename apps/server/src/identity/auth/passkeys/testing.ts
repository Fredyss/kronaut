import type { Database, TenantDb } from '@kronaut/db';
import {
  answerWith,
  makeTestPasskey,
  type TestAlgorithm,
  type TestPasskey,
  type Tweaks,
} from '../../../infrastructure/passkeys/testing.ts';
import { uuidBytes } from '../one-time-tokens/signed-token.ts';

const CLI = { kind: 'cli' } as const;

export const SITE = {
  rpId: 'kronaut.example.test',
  origin: 'https://kronaut.example.test',
} as const;

export interface Owned extends TestPasskey {
  readonly id: string;
  readonly userId: string;
}

// What adding a passkey stores, with the event that voids what was issued before.
export async function addTestPasskey(
  owner: Database,
  userId: string,
  {
    algorithm = 'ES256',
    synced = true,
    rpId = SITE.rpId,
    counter = 0,
    event = true,
  }: {
    readonly algorithm?: TestAlgorithm;
    readonly synced?: boolean;
    readonly rpId?: string;
    readonly counter?: number;
    readonly event?: boolean;
  } = {},
): Promise<Owned> {
  const passkey = makeTestPasskey(algorithm, { synced });
  const id = await owner.withActor(CLI, async (trx) => {
    const row = await trx
      .insertInto('user_passkeys')
      .values({
        user_id: userId,
        credential_id: passkey.credentialId,
        public_key: passkey.publicKey,
        algorithm: passkey.algorithm,
        rp_id: rpId,
        name: 'Passkey 1',
        sign_count: String(counter),
        synced,
        backed_up: synced,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    if (!event) return row.id;
    await trx
      .insertInto('security_events')
      .values({
        user_id: userId,
        kind: 'user.second_factor_added',
        detail: JSON.stringify({ factor: 'passkey' }),
      })
      .execute();
    return row.id;
  });
  return { ...passkey, id, userId };
}

export function passkeysOf(owner: Database, userId: string) {
  return owner.withActor(CLI, (trx) =>
    trx
      .selectFrom('user_passkeys')
      .select(['id', 'sign_count', 'backed_up', 'last_used_at'])
      .where('user_id', '=', userId)
      .orderBy('id')
      .execute(),
  );
}

export async function namesOf(owner: Database, userId: string): Promise<string[]> {
  const rows = await owner.withActor(CLI, (trx) =>
    trx.selectFrom('user_passkeys').select('name').where('user_id', '=', userId).execute(),
  );
  return rows.map(({ name }) => name);
}

export function ownAnswer(passkey: Owned, challenge: string, tweaks: Tweaks = {}) {
  return answerWith(
    passkey,
    { site: SITE, challenge, userHandle: uuidBytes(passkey.userId) },
    tweaks,
  );
}

export function holdAccount(id: string) {
  return (trx: TenantDb) =>
    trx.selectFrom('users').select('id').where('id', '=', id).forUpdate().execute();
}
