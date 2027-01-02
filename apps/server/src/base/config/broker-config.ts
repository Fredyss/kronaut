import { resolve } from 'node:path';
import {
  brokerSocket,
  type LogLevel,
  mediaKeysDir,
  type PublicUrls,
  parseLogLevel,
  parsePublicUrls,
} from './config.ts';
import { type Env, envValue, type ReadFile, requireEnv } from './env.ts';

// Only the broker's own container sees this one, so the app can't fill it and get the broker killed as hung.
const DEFAULT_PROBE_SOCKET = '/tmp/kronaut-broker-probe.sock';

export interface BrokerConfig extends PublicUrls {
  readonly databaseUrl: string;
  readonly dataDir: string;
  readonly mediaKeysDir: string;
  readonly socket: string;
  readonly probeSocket: string;
  readonly logLevel: LogLevel;
}

export function loadBrokerConfig(env: Env, readFile?: ReadFile): BrokerConfig {
  return {
    ...parsePublicUrls(env, readFile),
    databaseUrl: requireEnv(env, 'KRONAUT_BROKER_DATABASE_URL', readFile),
    dataDir: resolve(envValue(env, 'KRONAUT_DATA_DIR', readFile) ?? './data'),
    mediaKeysDir: mediaKeysDir(env, readFile),
    socket: brokerSocket(env, readFile),
    probeSocket: envValue(env, 'KRONAUT_BROKER_PROBE_SOCKET', readFile) ?? DEFAULT_PROBE_SOCKET,
    logLevel: parseLogLevel(envValue(env, 'KRONAUT_LOG_LEVEL', readFile)),
  };
}
