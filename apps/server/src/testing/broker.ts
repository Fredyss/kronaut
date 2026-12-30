import type { Keyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import { type Logger, pino } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { type BrokerClient, createBrokerClient, inProcess } from '../base/broker/client.ts';
import { createDispatch } from '../base/broker/dispatch.ts';
import { createProviderRegistry, type ProviderRegistry } from '../base/providers/providers.ts';
import { brokerHandlers } from '../start-broker.ts';

export interface TestBrokerOptions {
  readonly keyring: Keyring;
  readonly providers?: ProviderRegistry;
  readonly publicBaseUrl?: string;
  readonly logger?: Logger;
  readonly now?: () => Temporal.Instant;
  readonly shortenerHttp?: HttpClient;
  readonly linkBudgetMs?: number;
}

export interface TestBroker {
  readonly client: BrokerClient;
  stop(): Promise<void>;
}

export function testBrokerClient(db: Database, options: TestBrokerOptions): BrokerClient {
  const defaults = {
    providers: createProviderRegistry([], [], () => ({}) as HttpClient),
    publicBaseUrl: 'https://app.example.test',
    logger: pino({ level: 'silent' }),
  };
  const deps = { ...defaults, ...options };
  const dispatch = createDispatch(brokerHandlers({ ...deps, db }), deps.logger);
  return createBrokerClient(inProcess(dispatch));
}

// The real handlers over the broker's own login, so a missing grant fails the test.
export function startTestBroker(url: string, options: TestBrokerOptions): TestBroker {
  const db = createDatabase({ connectionString: url });
  return { client: testBrokerClient(db, options), stop: () => db.destroy() };
}
