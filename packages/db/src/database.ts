import { AsyncLocalStorage } from 'node:async_hooks';
import { Kysely, PostgresDialect, sql, type Transaction } from 'kysely';
import pg from 'pg';
import { type Actor, actorSetting, isUuid } from './actor.ts';
import type { DB } from './schema.gen.ts';
import { createSweeps, type Sweeps } from './sweeps.ts';

export type TenantDb = Transaction<DB>;

export interface DatabaseOptions {
  readonly lockTimeoutMs?: number;
  readonly statementTimeoutMs?: number;
  connectionString: string;
  maxConnections?: number;
  connectionWaitMs?: number;
  applicationName?: string;
  onPoolError?: (err: Error) => void;
}

export interface TenantOptions {
  readonly snapshot?: boolean;
}

export interface Database {
  withTenant<T>(
    workspaceId: string,
    actor: Actor,
    fn: (db: TenantDb) => Promise<T>,
    options?: TenantOptions,
  ): Promise<T>;
  withActor<T>(actor: Actor, fn: (db: TenantDb) => Promise<T>): Promise<T>;
  sweeps: Sweeps;
  destroy(): Promise<void>;
}

const transactionScope = new AsyncLocalStorage<true>();

export function inTransaction(): boolean {
  return transactionScope.getStore() === true;
}

const CONNECTION_WAIT_MS = 30_000;
// pg-pool gives these two errors no code: one for a full pool, one for a connection that never opens.
const WAIT_EXPIRED: ReadonlySet<string> = new Set([
  'timeout exceeded when trying to connect',
  'Connection terminated due to connection timeout',
]);

const TIMESTAMP_OID = 1114;
const DATE_OID = 1082;

function rawString(value: string): string {
  return value;
}

const typeParsers = {
  getTypeParser(oid: number, format?: 'text' | 'binary'): unknown {
    if (oid === TIMESTAMP_OID || oid === DATE_OID) return rawString;
    return pg.types.getTypeParser(oid, format as 'text');
  },
} as pg.CustomTypesConfig;

export function connectionWaitExpired(err: unknown): boolean {
  return err instanceof Error && WAIT_EXPIRED.has(err.message);
}

export function createDatabase(options: DatabaseOptions): Database {
  const config: pg.PoolConfig = {
    connectionString: options.connectionString,
    types: typeParsers,
    connectionTimeoutMillis: options.connectionWaitMs ?? CONNECTION_WAIT_MS,
  };
  if (options.maxConnections !== undefined) config.max = options.maxConnections;
  if (options.lockTimeoutMs !== undefined) config.lock_timeout = options.lockTimeoutMs;
  if (options.statementTimeoutMs !== undefined) {
    config.statement_timeout = options.statementTimeoutMs;
  }
  if (options.applicationName !== undefined) config.application_name = options.applicationName;

  const pool = new pg.Pool(config);
  const onLost = options.onPoolError ?? ((err: Error) => process.emitWarning(err));
  pool.on('error', onLost);
  // The pool listens only to idle clients. One lost between two queries of a transaction would end the process. Its next
  // query fails anyway, but without the reason, which is reported here. While a query runs, that query gets the reason.
  const inUse = new WeakSet<pg.PoolClient>();
  pool.on('acquire', (client) => inUse.add(client));
  pool.on('release', (_error, client) => inUse.delete(client));
  pool.on('connect', (client) =>
    client.on('error', (error) => {
      if (inUse.delete(client)) onLost(error);
    }),
  );

  const db = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });

  return {
    async withTenant(workspaceId, actor, fn, options = {}) {
      if (!isUuid(workspaceId)) throw new TypeError('workspaceId must be a uuid');
      const actorValue = actorSetting(actor);
      const workspaceValue = workspaceId.toLowerCase();
      const begin =
        options.snapshot === true
          ? db.transaction().setIsolationLevel('repeatable read').setAccessMode('read only')
          : db.transaction();
      return await begin.execute(async (trx) => {
        await sql`
          select set_config('app.workspace_id', ${workspaceValue}, true),
                 set_config('app.actor', ${actorValue}, true)
        `.execute(trx);
        return await transactionScope.run(true, () => fn(trx));
      });
    },
    async withActor(actor, fn) {
      const actorValue = actorSetting(actor);
      return await db.transaction().execute(async (trx) => {
        await sql`select set_config('app.actor', ${actorValue}, true)`.execute(trx);
        return await transactionScope.run(true, () => fn(trx));
      });
    },
    sweeps: createSweeps(db),
    async destroy() {
      await db.destroy();
    },
  };
}
