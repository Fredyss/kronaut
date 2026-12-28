import { installGlobalDispatcher } from '@kronaut/egress';
import { type Logger, pino } from 'pino';
import { loadBrokerConfig } from './base/config/broker-config.ts';
import { type LogLevel, loadServerConfig, parseRole } from './base/config/config.ts';
import { ConfigError } from './base/config/env.ts';
import type { StartedBroker } from './start-broker.ts';

const SHUTDOWN_TIMEOUT_MS = 30_000;
const REDACT = [
  'password',
  'secret',
  'token',
  '*.password',
  '*.secret',
  '*.token',
  'headers.authorization',
  'headers.cookie',
  '*.headers.authorization',
  '*.headers.cookie',
];

interface Process {
  readonly logLevel: LogLevel;
  readonly base: Readonly<Record<string, string>>;
  start(logger: Logger): Promise<StartedBroker & { readonly port?: number | null }>;
}

// Each role loads only its own code: the broker stays small and never holds the app's modules.
function processOf(env: NodeJS.ProcessEnv, argv: readonly string[]): Process {
  if (parseRole(argv) === 'broker') {
    const config = loadBrokerConfig(env);
    return {
      logLevel: config.logLevel,
      base: { role: 'broker' },
      start: async (logger) =>
        (await import('./start-broker.ts')).startBroker(config, { logger, env }),
    };
  }
  const config = loadServerConfig(env, argv);
  return {
    logLevel: config.logLevel,
    base: { role: config.role, worker: config.workerId },
    start: async (logger) =>
      (await import('./start.ts')).startServer(config, {
        logger,
        env,
        onFailure: (err) => {
          logger.fatal({ err }, 'job worker failed');
          void shutdown(1);
        },
      }),
  };
}

let role: Process;
try {
  role = processOf(process.env, process.argv.slice(2));
} catch (err) {
  if (!(err instanceof ConfigError)) throw err;
  pino({ base: null }).fatal(err.message);
  process.exit(1);
}

const logger = pino({
  level: role.logLevel,
  base: role.base,
  redact: { paths: REDACT, censor: '[redacted]' },
});

installGlobalDispatcher();

let exiting = false;
const started = role.start(logger);

async function shutdown(code: number): Promise<void> {
  if (exiting) return;
  exiting = true;
  const force = setTimeout(() => {
    logger.fatal('shutdown timed out');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  try {
    await (await started).stop();
    process.exitCode = code;
  } catch (err) {
    logger.error({ err }, 'shutdown failed');
    process.exitCode = 1;
  } finally {
    clearTimeout(force);
  }
}

for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    logger.info({ signal }, 'shutting down');
    void shutdown(0);
  });
}

try {
  const server = await started;
  logger.info({ port: server.port }, 'kronaut started');
} catch (err) {
  logger.fatal({ err }, 'startup failed');
  process.exitCode = 1;
}
