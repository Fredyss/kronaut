import type { Keyring } from '@kronaut/credentials';
import { createDatabase } from '@kronaut/db';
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
}

export interface TestBroker {
  readonly client: BrokerClient;
  stop(): Promise<void>;
}

// The real handlers over the broker's own login, so a missing grant fails the test.
export function startTestBroker(url: string, options: TestBrokerOptions): TestBroker {
  const db = createDatabase({ connectionString: url });
  const defaults = {
    providers: createProviderRegistry([], [], () => ({}) as HttpClient),
    publicBaseUrl: 'https://app.example.test',
    logger: pino({ level: 'silent' }),
  };
  const deps = { ...defaults, ...options };
  const dispatch = createDispatch(brokerHandlers({ ...deps, db }), deps.logger);
  return { client: createBrokerClient(inProcess(dispatch)), stop: () => db.destroy() };
}
