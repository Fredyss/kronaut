import pg from 'pg';

export interface SessionLock {
  held(): Promise<boolean>;
  release(): Promise<void>;
}

// Held by a connection of its own and outside any transaction, so it can last for hours without holding up an index
// build, and Postgres gives it up when the process dies.
export async function takeSessionLock(
  connectionString: string,
  name: string,
): Promise<SessionLock | null> {
  const client = new pg.Client({
    connectionString,
    application_name: 'kronaut-lock',
    connectionTimeoutMillis: 30_000,
    query_timeout: 30_000,
    keepAlive: true,
  });
  let lost = false;
  client.on('error', () => {
    lost = true;
  });
  await client.connect();
  const end = async () => {
    await client.end().catch(() => undefined);
  };
  try {
    const { rows } = await client.query<{ locked: boolean }>(
      'select pg_try_advisory_lock(hashtextextended($1, 0)) as locked',
      [name],
    );
    if (rows[0]?.locked !== true) {
      await end();
      return null;
    }
  } catch (error) {
    await end();
    throw error;
  }
  return {
    async held() {
      if (lost) return false;
      try {
        await client.query('select 1');
        return true;
      } catch {
        return false;
      }
    },
    release: end,
  };
}
