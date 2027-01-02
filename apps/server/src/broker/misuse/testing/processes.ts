import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { type IncomingHttpHeaders, type IncomingMessage, request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { expect, vi } from 'vitest';
import { keyring } from '../../../access/channels/testing.ts';
import type { FixtureUrls } from '../../../steps/publish/testing.ts';
import { keepSecret } from './network.ts';

const MAIN = resolve(import.meta.dirname, '../../../main.ts');
const BOOT_MS = 30_000;

type Urls = FixtureUrls & { readonly brokerUrl: string };

interface Program {
  readonly child: ChildProcess;
  readonly output: () => string;
}

export interface Processes {
  readonly origin: string;
  readonly secret: Uint8Array;
  readonly output: Readonly<Record<'app' | 'broker', () => string>>;
  readonly stop: () => Promise<void>;
}

async function freePort(): Promise<number> {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const address = probe.address();
  probe.close();
  await once(probe, 'close');
  if (address === null || typeof address === 'string') throw new Error('no free port');
  return address.port;
}

function launch(role: string, env: Record<string, string>): Program {
  let output = '';
  const child = spawn(process.execPath, [MAIN, `--role=${role}`], { env, stdio: 'pipe' });
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk: Buffer) => {
      output += chunk.toString('utf8');
    });
  }
  return { child, output: () => output };
}

async function ended({ child }: Program): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill('SIGTERM');
  await once(child, 'exit');
}

const passwordOf = (url: string) => decodeURIComponent(new URL(url).password);

// The key, the instance secret and the logins of the two are as secret as what they protect.
function kept(name: string, value: string): string {
  return keepSecret(value, name);
}

// The app server with its jobs and the broker, each as the process it is on a server.
export async function startProcesses(test: Urls): Promise<Processes> {
  const dir = await mkdtemp(join(tmpdir(), 'kb-both-'));
  const port = await freePort();
  const origin = `http://localhost:${port}`;
  for (const url of [test.appUrl, test.brokerUrl]) kept('the database', passwordOf(url));
  const secret = randomBytes(32);
  const shared = {
    KRONAUT_PUBLIC_URL: origin,
    KRONAUT_MEDIA_URL: 'https://media.invalid',
    KRONAUT_BROKER_SOCKET: join(dir, 'broker.sock'),
    KRONAUT_LOG_LEVEL: 'trace',
    KRONAUT_DATA_DIR: dir,
  };
  const broker = launch('broker', {
    ...shared,
    KRONAUT_BROKER_DATABASE_URL: test.brokerUrl,
    KRONAUT_BROKER_PROBE_SOCKET: join(dir, 'probe.sock'),
    KRONAUT_KEK_1: kept('the broker', Buffer.from(keyring.key(1)).toString('base64')),
  });
  const app = launch('all', {
    ...shared,
    KRONAUT_PORT: String(port),
    KRONAUT_DATABASE_URL: test.appUrl,
    KRONAUT_INSTANCE_ID: randomUUID(),
    KRONAUT_SECRET: kept('the app', secret.toString('base64')),
    KRONAUT_WORKER_ID: 'both-processes',
  });
  const stop = async () => {
    await ended(app);
    await ended(broker);
    await rm(dir, { recursive: true, force: true });
  };
  const running = { app: app.output, broker: broker.output };
  try {
    for (const output of Object.values(running)) {
      const started = () => expect(output()).toContain('kronaut started');
      await vi.waitFor(started, { timeout: BOOT_MS, interval: 100 });
    }
  } catch (error) {
    await stop();
    throw error;
  }
  return { origin, secret, output: running, stop };
}

export interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly text: string;
}

export async function send(
  method: string,
  url: string,
  headers: Record<string, string>,
  body?: string,
): Promise<Reply> {
  const { promise, resolve: answered, reject } = Promise.withResolvers<IncomingMessage>();
  request(url, { method, headers }, answered).once('error', reject).end(body);
  const response = await promise;
  const { statusCode: status = 0 } = response;
  return { status, headers: response.headers, text: await text(response) };
}
