import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Keyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import { createLocalStore } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { type Logger, pino } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { type BrokerClient, createBrokerClient, inProcess } from '../base/broker/client.ts';
import { createDispatch, type Dispatch } from '../base/broker/dispatch.ts';
import { createProviderRegistry, type ProviderRegistry } from '../base/providers/providers.ts';
import { createMediaRoom, type MediaFiles } from '../broker/publish/media.ts';
import { brokerHandlers } from '../start-broker.ts';

export interface TestBrokerOptions {
  readonly keyring: Keyring;
  readonly providers?: ProviderRegistry;
  readonly publicBaseUrl?: string;
  readonly logger?: Logger;
  readonly now?: () => Temporal.Instant;
  readonly shortenerHttp?: HttpClient;
  readonly linkBudgetMs?: number;
  readonly files?: Partial<MediaFiles>;
  readonly stopping?: AbortSignal;
}

export const TEST_MEDIA_ORIGIN = 'https://media.example.test';
const TEST_ROOM_BYTES = 64 * 1024 * 1024;

export function testFiles(files: Partial<MediaFiles> = {}): MediaFiles {
  return {
    store: createLocalStore(join(tmpdir(), `kronaut-test-${randomUUID()}`), TEST_SEALING),
    room: createMediaRoom(TEST_ROOM_BYTES),
    mediaOrigin: TEST_MEDIA_ORIGIN,
    ...files,
  };
}

export interface TestBroker {
  readonly client: BrokerClient;
  readonly db: Database;
  stop(): Promise<void>;
}

export function testDispatch(db: Database, options: TestBrokerOptions): Dispatch {
  const defaults = {
    providers: createProviderRegistry([], [], () => ({}) as HttpClient),
    publicBaseUrl: 'https://app.example.test',
    logger: pino({ level: 'silent' }),
  };
  const deps = { ...defaults, ...options };
  return createDispatch(
    brokerHandlers({ ...deps, db, files: testFiles(options.files) }),
    deps.logger,
  );
}

export function testBrokerClient(db: Database, options: TestBrokerOptions): BrokerClient {
  return createBrokerClient(inProcess(testDispatch(db, options)));
}

// The real handlers over the broker's own login, so a missing grant fails the test.
export function startTestBroker(url: string, options: TestBrokerOptions): TestBroker {
  const db = createDatabase({ connectionString: url });
  return { client: testBrokerClient(db, options), db, stop: () => db.destroy() };
}
