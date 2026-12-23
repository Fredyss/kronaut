import {
  brokerSocket,
  type Env,
  envValue,
  type LogLevel,
  type PublicUrls,
  parseLogLevel,
  parsePublicUrls,
  type ReadFile,
  requireEnv,
} from './config.ts';

export interface BrokerConfig extends PublicUrls {
  readonly databaseUrl: string;
  readonly socket: string;
  readonly logLevel: LogLevel;
}

export function loadBrokerConfig(env: Env, readFile?: ReadFile): BrokerConfig {
  return {
    ...parsePublicUrls(env, readFile),
    databaseUrl: requireEnv(env, 'KRONAUT_BROKER_DATABASE_URL', readFile),
    socket: brokerSocket(env, readFile),
    logLevel: parseLogLevel(envValue(env, 'KRONAUT_LOG_LEVEL', readFile)),
  };
}
