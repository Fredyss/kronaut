import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import type { Logger } from 'pino';
import type { DeletionLog } from './log.ts';

// Only the first log counts as complete. One that an import made stands in for a log that may be elsewhere.
async function register(db: Database, log: DeletionLog): Promise<void> {
  const head = await log.ensure();
  if (head === null || head.afterImport) return;
  await db.withActor({ kind: 'system' }, async (trx) => {
    await sql`select instance_set_deletion_log(${head.id}::uuid)`.execute(trx);
  });
}

// A deletion fails by itself while the log can't be written, so posts go on being published.
export async function registerDeletionLog(
  db: Database,
  log: DeletionLog,
  logger: Logger,
): Promise<void> {
  try {
    await register(db, log);
  } catch (err) {
    logger.error({ err }, 'the deletion log cannot be opened; no workspace can be deleted');
  }
}
