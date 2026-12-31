import { appendFile } from 'node:fs/promises';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import { pino } from 'pino';
import { createBrokerClient } from '../../../base/broker/client.ts';
import { listenOnSocket } from '../../../base/broker/listener.ts';
import { overSocket } from '../../../base/broker/socket-exchange.ts';
import { createProviderRegistry } from '../../../base/providers/providers.ts';
import { publishDeps, runPublish } from '../../../steps/publish/task.ts';
import { fakeProvider } from '../../../steps/publish/testing/fake.ts';
import { testDispatch } from '../../../testing/broker.ts';

// One half of a publish run in a process of its own, so that a test can kill it: the broker, which kills itself at the
// point it is told, or the worker, which the test's network kills.
const [role = '', databaseUrl = '', socket = '', ...rest] = process.argv.slice(2);
const logger = pino({ level: 'silent' });
const db = createDatabase({ connectionString: databaseUrl });
const fake = fakeProvider();
const providers = createProviderRegistry([fake.manifest], [fake.runtime], () => ({}) as HttpClient);

async function die(): Promise<void> {
  process.kill(process.pid, 'SIGKILL');
  await new Promise(() => undefined);
}

async function broker(point: string, ledger: string): Promise<void> {
  const key = Buffer.from(process.env.TEST_KEY ?? '', 'hex');
  const accept = async (): Promise<void> => {
    await appendFile(ledger, 'sent\n');
    await die();
  };
  fake.script({
    kind: 'publish',
    ...(point === 'before' ? { beforePublic: die } : { afterPublic: accept }),
  });
  await listenOnSocket(
    socket,
    testDispatch(db, { keyring: createKeyring(new Map([[1, key]])), providers }),
  );
  process.send?.('ready');
}

async function worker(workspaceId: string, id: string): Promise<void> {
  const media = { signedUrl: () => Promise.reject(new Error('no media')) } as never;
  const store = {} as never;
  const client = createBrokerClient(overSocket(socket));
  const deps = publishDeps({
    db,
    broker: client,
    providers,
    media,
    store,
    logger,
    workerId: 'killed',
  });
  await runPublish(deps, { workspaceId, id });
}

const [first = '', second = ''] = rest;
await (role === 'broker' ? broker(first, second) : worker(first, second));
