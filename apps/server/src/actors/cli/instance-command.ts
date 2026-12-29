import { createDatabase, migrate } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { envValue, parseUuid, requireEnv } from '../../base/config/env.ts';
import { installJobQueue, jobLogger } from '../../infrastructure/jobs/job-queue.ts';
import { ensureBrokerLogin, limitAppLogin } from './broker-login.ts';
import { logger, messages, noArgs, stderrLogger, withDatabase } from './context.ts';
import { release, restoreComplete } from './instance.ts';
import { undoReminder } from './reminder.ts';

export async function migrateCommand(args: readonly string[]): Promise<void> {
  noArgs(args);
  const connectionString = requireEnv(process.env, 'KRONAUT_MIGRATION_DATABASE_URL');
  const brokerPassword = envValue(process.env, 'KRONAUT_BROKER_LOGIN_PASSWORD');
  const { applied } = await migrate({ connectionString, log: (message) => logger.info(message) });
  const owner = createDatabase({ connectionString, applicationName: 'kronaut-migrate' });
  try {
    await installJobQueue(connectionString, owner, jobLogger(logger));
    await limitAppLogin(owner, logger);
    if (brokerPassword !== undefined) await ensureBrokerLogin(owner, brokerPassword);
  } finally {
    await owner.destroy();
  }
  logger.info({ applied }, 'migrate complete');
}

export async function restoreCompleteCommand(args: readonly string[]): Promise<void> {
  noArgs(args);
  const started = Temporal.Now.instant();
  const epoch = await withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (db) =>
    restoreComplete({ db, logger: stderrLogger }),
  );
  process.stdout.write(`${epoch}\n`);
  process.stderr.write(`${messages.restore_check_people({})}\n`);
  process.stderr.write(`${undoReminder(started)}\n`);
}

export async function releaseCommand(args: readonly string[]): Promise<void> {
  noArgs(args);
  const instanceId = parseUuid(
    'KRONAUT_INSTANCE_ID',
    requireEnv(process.env, 'KRONAUT_INSTANCE_ID'),
  );
  await withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (db) =>
    release({ db, logger: stderrLogger }, instanceId),
  );
}
