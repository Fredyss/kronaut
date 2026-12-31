import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

const id = (n: number) => `01900000-0000-7000-8000-00000000000${n}`;
const WITH_APP = id(1);
const SWITCHED_OFF = id(2);
const WITHOUT = id(3);

let container: StartedPostgreSqlContainer;
let url: string;

// The connection ends without a commit, so nothing it writes stays.
async function as(role: string, userId: string, statement: string): Promise<unknown[]> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(`begin; set role ${role}; set app.actor = 'user:${userId}'`);
    return (await client.query(statement)).rows;
  } finally {
    await client.end();
  }
}

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  url = await createDatabaseIn(container, 'authenticator');
  await recordThrough(url, 95);
  await query(
    url,
    `insert into users (id, email, email_normalized, password_hash, totp_secret_ciphertext, totp_nonce,
                        totp_wrapped_dek, totp_kek_version, totp_last_step, totp_failures, totp_off_at)
     values ('${WITH_APP}', 'a@x', 'a@x', 'h', 'sealed-a', 'nonce-a', 'dek-a', 1, 58000000, 2, null),
            ('${SWITCHED_OFF}', 'b@x', 'b@x', 'h', 'sealed-b', 'nonce-b', 'dek-b', 2, null, 100, now()),
            ('${WITHOUT}', 'c@x', 'c@x', 'h', null, null, null, null, null, 0, null)`,
  );
  await migrate({ connectionString: url });
}, 180_000);

afterAll(async () => {
  await container?.stop();
});

describe('the upgrade that moves authenticator secrets (AUTH-06)', () => {
  it('keeps each sealed secret as it was, in use by its person, and the counts beside it', async () => {
    const rows = await query(
      url,
      `select u.id, encode(s.ciphertext, 'escape') as secret, encode(s.nonce, 'escape') as nonce,
              encode(s.wrapped_dek, 'escape') as dek, s.kek_version as kek, u.totp_last_step as step,
              u.totp_failures as failures, u.totp_off_at is not null as off
         from users u join user_totp_seeds s on s.user_id = u.id and s.id = u.totp_seed_id order by u.id`,
    );
    expect(rows).toEqual([
      ...[{ id: WITH_APP, secret: 'sealed-a', nonce: 'nonce-a', dek: 'dek-a', kek: 1 }].map(
        (row) => ({ ...row, step: '58000000', failures: 2, off: false }),
      ),
      ...[{ id: SWITCHED_OFF, secret: 'sealed-b', nonce: 'nonce-b', dek: 'dek-b', kek: 2 }].map(
        (row) => ({ ...row, step: null, failures: 100, off: true }),
      ),
    ]);
    expect(await query(url, 'select user_id from user_totp_seeds')).toHaveLength(2);
  });

  it('leaves no secret in the old columns', async () => {
    const left = await query(
      url,
      `select id from users where num_nonnulls(totp_secret_ciphertext, totp_nonce, totp_wrapped_dek,
                                               totp_kek_version) > 0`,
    );
    expect(left).toEqual([]);
  });

  it('says the same about who has a second factor', async () => {
    const found = await query<{ second_factor: string }>(
      url,
      `select l.second_factor from unnest(array['a@x', 'b@x', 'c@x']) with ordinality as e (email, n),
              lateral auth_login_lookup(e.email, 'x.example') l order by e.n`,
    );
    expect(found.map((row) => row.second_factor)).toEqual(['working', 'stuck', 'none']);
  });

  it('stops a server from before the upgrade from taking a person for one without an app', async () => {
    const before = as('kronaut_app', WITH_APP, 'select totp_secret_ciphertext from users');
    await expect(before).rejects.toMatchObject({ code: '42501' });
    const older = as('kronaut_app', WITH_APP, `select * from auth_login_lookup('a@x')`);
    await expect(older).rejects.toMatchObject({ code: '42883' });
  });

  it('shows the broker the secrets of the acting person only, and the app none', async () => {
    const own = await as('kronaut_broker', WITH_APP, 'select user_id from user_totp_seeds');
    expect(own).toEqual([{ user_id: WITH_APP }]);
    const add = (who: string) =>
      as(
        'kronaut_broker',
        WITHOUT,
        `insert into user_totp_seeds (user_id, ciphertext, nonce, wrapped_dek, kek_version)
         values ('${who}', 'x', 'x', 'x', 1)`,
      );
    await expect(add(WITH_APP)).rejects.toMatchObject({ code: '42501' });
    expect(await add(WITHOUT)).toEqual([]);
    const app = as('kronaut_app', WITH_APP, 'select id from user_totp_seeds');
    await expect(app).rejects.toMatchObject({ code: '42501' });
  });

  it('lets nobody use the secret of another person', async () => {
    const [theirs] = await query<{ id: string }>(
      url,
      `select id from user_totp_seeds where user_id = '${SWITCHED_OFF}'`,
    );
    const use = as('kronaut_app', WITH_APP, `update users set totp_seed_id = '${theirs?.id}'`);
    await expect(use).rejects.toMatchObject({ code: '23503' });
  });
});
