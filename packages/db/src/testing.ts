import { randomBytes } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { migrate } from './migrate.ts';

export const POSTGRES_IMAGE =
  'postgres:17.12-alpine3.23@sha256:57a828ad76b719bbed499fc30f71754bbe37d78c8c4c990a1a2096380b8d7ca5';

export interface TestDatabase {
  ownerUrl: string;
  appUrl: string;
  operatorUrl: string;
  brokerUrl: string;
  stop(): Promise<void>;
}

function loginUrl(ownerUrl: string, username: string, password: string): string {
  const url = new URL(ownerUrl);
  url.username = username;
  url.password = password;
  return url.toString();
}

const STOP_ATTEMPTS = 3;
const STOP_RETRY_MS = 500;

// Docker can still report the container as running right after stop returns, so the remove gets a 409; stop() only caches success, so a later call removes it.
async function stopContainer(container: StartedPostgreSqlContainer): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await container.stop();
      return;
    } catch (error) {
      const conflict = (error as { statusCode?: number }).statusCode === 409;
      if (!conflict || attempt === STOP_ATTEMPTS) throw error;
      await setTimeout(STOP_RETRY_MS * attempt);
    }
  }
}

const CLOSING_LIMIT_MS = 5_000;
const CLOSING_POLL_MS = 20;

// A pool can say that it ended while its connections are still closing, and graphile-worker takes its error handlers
// away before that. Should Postgres stop first, such a connection fails the whole run with an uncaught error.
async function connectionsClosed(ownerUrl: string): Promise<void> {
  const client = new pg.Client({ connectionString: ownerUrl });
  client.on('error', () => undefined);
  await client.connect();
  try {
    for (let waited = 0; waited < CLOSING_LIMIT_MS; waited += CLOSING_POLL_MS) {
      const { rowCount } = await client.query(
        `select 1 from pg_stat_activity
          where backend_type = 'client backend' and pid <> pg_backend_pid() limit 1`,
      );
      if (rowCount === 0) return;
      await setTimeout(CLOSING_POLL_MS);
    }
  } finally {
    await client.end();
  }
}

// graphile-worker's runOnce() and runner.stop() return while the end of the last job is still being written, and don't
// wait for the pool that they open themselves. This one is closed only after that, once every client is back in it.
export async function withPool<T>(
  connectionString: string,
  use: (pgPool: pg.Pool) => Promise<T>,
): Promise<T> {
  const pool = new pg.Pool({ connectionString });
  const ignore = () => undefined;
  pool.on('error', ignore);
  pool.on('connect', (client) => client.on('error', ignore));
  try {
    return await use(pool);
  } finally {
    await pool.end();
  }
}

export async function startTestDatabase(): Promise<TestDatabase> {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  try {
    const ownerUrl = container.getConnectionUri();
    await migrate({ connectionString: ownerUrl });

    const appPassword = randomBytes(16).toString('hex');
    const operatorPassword = randomBytes(16).toString('hex');
    const brokerPassword = randomBytes(16).toString('hex');
    const client = new pg.Client({ connectionString: ownerUrl });
    await client.connect();
    try {
      await client.query(
        `create role kronaut_app_login login password ${client.escapeLiteral(appPassword)} in role kronaut_app`,
      );
      await client.query(
        `create role kronaut_operator_login login password ${client.escapeLiteral(operatorPassword)} in role kronaut_operator`,
      );
      await client.query(
        `create role kronaut_broker_login login password ${client.escapeLiteral(brokerPassword)} in role kronaut_broker`,
      );
    } finally {
      await client.end();
    }

    return {
      ownerUrl,
      appUrl: loginUrl(ownerUrl, 'kronaut_app_login', appPassword),
      operatorUrl: loginUrl(ownerUrl, 'kronaut_operator_login', operatorPassword),
      brokerUrl: loginUrl(ownerUrl, 'kronaut_broker_login', brokerPassword),
      stop: async () => {
        await connectionsClosed(ownerUrl).catch(() => undefined);
        await stopContainer(container);
      },
    };
  } catch (error) {
    await stopContainer(container).catch(() => undefined);
    throw error;
  }
}
