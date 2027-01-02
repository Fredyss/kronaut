import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { testKeysIn } from '@kronaut/media/testing';
import { pino } from 'pino';
import { DEFAULT_SOURCE_URL, type ServerConfig } from '../src/base/config/config.ts';
import type { StartedServer } from '../src/base/http/listen.ts';
import { installJobQueue } from '../src/infrastructure/jobs/job-queue.ts';
import { startServer } from '../src/start.ts';
import { type StartedBroker, startBroker } from '../src/start-broker.ts';
import { OWNER } from './env.ts';
import { type Seeded, seed } from './seed.ts';

const WEB_DIR = resolve(import.meta.dirname, '../../web/dist/web');

export interface Instance extends Seeded {
  readonly baseUrl: string;
  readonly stop: () => Promise<void>;
}

function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      probe.close(() => {
        if (address === null || typeof address === 'string') fail(new Error('no free port'));
        else done(address.port);
      });
    });
  });
}

async function installQueue(test: TestDatabase): Promise<void> {
  const owner = createDatabase({ connectionString: test.ownerUrl });
  try {
    await installJobQueue(test.ownerUrl, owner);
  } finally {
    await owner.destroy();
  }
}

function config(
  test: TestDatabase,
  ports: { readonly app: number; readonly media: number },
  dirs: { readonly dataDir: string; readonly mediaKeysDir: string },
): ServerConfig {
  const port = ports.app;
  return {
    role: 'api',
    port,
    databaseUrl: test.appUrl,
    publicUrl: new URL(`http://localhost:${port}/`),
    mediaUrl: new URL(`http://127.0.0.1:${ports.media}/`),
    ...dirs,
    instanceId: randomUUID(),
    secret: randomBytes(32),
    access: null,
    logLevel: 'silent',
    workerId: 'e2e-api',
    webDir: WEB_DIR,
    smtp: null,
    instanceAdmins: [OWNER.email],
    sourceUrl: DEFAULT_SOURCE_URL,
    brokerSocket: join(dirs.dataDir, 'broker.sock'),
  };
}

async function boot(
  test: TestDatabase,
  dataDir: string,
): Promise<Seeded & { server: StartedServer; broker: StartedBroker; baseUrl: string }> {
  const logger = pino({ level: process.env.E2E_LOG === undefined ? 'silent' : 'info' });
  const env = { KRONAUT_KEK_1: randomBytes(32).toString('base64') };
  const mediaPort = await freePort();
  const settings = config(
    test,
    { app: await freePort(), media: mediaPort },
    { dataDir, mediaKeysDir: await testKeysIn(dataDir) },
  );
  await installQueue(test);
  const seeded = await seed({
    test,
    secret: settings.secret,
    publicUrl: settings.publicUrl,
    env,
    logger,
  });
  const broker = await startBroker(
    {
      databaseUrl: test.brokerUrl,
      socket: settings.brokerSocket,
      probeSocket: join(dataDir, 'probe.sock'),
      logLevel: settings.logLevel,
      publicUrl: settings.publicUrl,
      mediaUrl: settings.mediaUrl,
      dataDir,
      mediaKeysDir: settings.mediaKeysDir,
    },
    { logger, env },
  );
  const options = {
    logger,
    env,
    onFailure: (err: unknown) => logger.error({ err }, 'server failed'),
  };
  const media = await startServer({ ...settings, role: 'media', port: mediaPort }, options);
  const api = await startServer(settings, options);
  const server = { ...api, stop: async () => void (await Promise.all([api.stop(), media.stop()])) };
  return { server, broker, baseUrl: settings.publicUrl.origin, ...seeded };
}

export async function startInstance(): Promise<Instance> {
  if (!existsSync(join(WEB_DIR, 'index.html'))) {
    throw new Error(`${WEB_DIR}/index.html is missing; run pnpm --filter @kronaut/web build first`);
  }
  const test = await startTestDatabase();
  const dataDir = await mkdtemp(join(tmpdir(), 'kronaut-e2e-'));
  let booted: Awaited<ReturnType<typeof boot>>;
  try {
    booted = await boot(test, dataDir);
  } catch (err) {
    await test.stop();
    await rm(dataDir, { recursive: true, force: true });
    throw err;
  }
  return {
    baseUrl: booted.baseUrl,
    setupLink: booted.setupLink,
    newcomerLink: booted.newcomerLink,
    passkeyNewcomerLink: booted.passkeyNewcomerLink,
    coded: booted.coded,
    keyed: booted.keyed,
    stop: async () => {
      try {
        await booted.server.stop();
        await booted.broker.stop();
      } finally {
        await test.stop();
        await rm(dataDir, { recursive: true, force: true });
      }
    },
  };
}
