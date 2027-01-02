import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestDatabase, type TestDatabase } from './testing.ts';

const REFUSED = '42501';
const EVERYTHING = '*';
const WORKSPACE = '00000000-0000-7000-8000-0000000000b1';
const SEALED = ['ciphertext', 'nonce', 'wrapped_dek', 'kek_version', 'aad_v'];

interface Guarded {
  readonly table: string;
  readonly hidden: readonly string[] | typeof EVERYTHING;
  readonly writable: readonly string[];
}

const GUARDED: readonly Guarded[] = [
  { table: 'account_credentials', hidden: SEALED, writable: [] },
  {
    table: 'social_accounts',
    hidden: [],
    writable: ['brand_id', 'location_id', 'saved_text_id', 'shorten_links'],
  },
  {
    table: 'provider_apps',
    hidden: [
      ...['ciphertext', 'nonce', 'wrapped_dek'].map((part) => `client_secret_${part}`),
      'kek_version',
      ...['ciphertext', 'nonce', 'wrapped_dek', 'kek_version'].map((part) => `bot_token_${part}`),
    ],
    writable: [],
  },
  { table: 'provider_app_keys', hidden: SEALED, writable: [] },
  {
    table: 'link_shorteners',
    hidden: ['key_ciphertext', 'key_nonce', 'key_wrapped_dek', 'kek_version', 'aad_v'],
    writable: [],
  },
  { table: 'short_links', hidden: [], writable: [] },
  {
    table: 'webhook_endpoints',
    hidden: [
      ...['ciphertext', 'nonce', 'wrapped_dek'].map((part) => `secret_${part}`),
      'kek_version',
      ...['ciphertext', 'nonce', 'wrapped_dek'].map((part) => `previous_secret_${part}`),
    ],
    writable: [
      'description',
      'events',
      'enabled',
      'disabled_reason',
      'consecutive_failures',
      'failing_since',
      'paused_at',
      'updated_at',
    ],
  },
  { table: 'destination_sends', hidden: ['provider_state'], writable: [] },
  { table: 'destination_resends', hidden: EVERYTHING, writable: [] },
  { table: 'channel_connects', hidden: EVERYTHING, writable: [] },
  { table: 'user_totp_seeds', hidden: EVERYTHING, writable: [] },
];

let test: TestDatabase;
let app: pg.Client;

beforeAll(async () => {
  test = await startTestDatabase();
  app = new pg.Client({ connectionString: test.appUrl });
  await app.connect();
  await app.query(
    `select set_config('app.actor', 'system', false), set_config('app.workspace_id', $1, false)`,
    [WORKSPACE],
  );
});

afterAll(async () => {
  await app?.end();
  await test?.stop();
});

async function refusal(statement: string): Promise<string | null> {
  try {
    await app.query(statement);
    return null;
  } catch (error) {
    return error instanceof pg.DatabaseError ? (error.code ?? '') : String(error);
  }
}

async function columnsOf(table: string): Promise<string[]> {
  const { rows } = await app.query<{ attname: string }>(
    `select attname from pg_attribute
      where attrelid = $1::regclass and attnum > 0 and not attisdropped and attgenerated = ''`,
    [table],
  );
  return rows.map(({ attname }) => attname);
}

async function refusedColumns(
  columns: readonly string[],
  statement: (column: string) => string,
): Promise<string[]> {
  const refused: string[] = [];
  for (const column of columns) {
    const code = await refusal(statement(column));
    if (code === REFUSED) refused.push(column);
    else expect(code, statement(column)).toBeNull();
  }
  return refused.toSorted();
}

describe('what only the broker may read or write (TEN-04, SEC-06)', () => {
  it.each(GUARDED)('holds the app to its part of $table', async ({ table, hidden, writable }) => {
    const columns = await columnsOf(table);
    const guarded = columns.filter((column) => !writable.includes(column));

    expect(await refusedColumns(columns, (column) => `select ${column} from ${table}`)).toEqual(
      (hidden === EVERYTHING ? columns : [...hidden]).toSorted(),
    );
    expect(
      await refusedColumns(columns, (column) => `update ${table} set ${column} = null where false`),
    ).toEqual(guarded.toSorted());
    expect(await refusal(`insert into ${table} default values`)).toBe(REFUSED);
    expect(await refusal(`delete from ${table}`)).toBe(REFUSED);
    expect(await refusal(`truncate ${table}`)).toBe(REFUSED);
  });
});
