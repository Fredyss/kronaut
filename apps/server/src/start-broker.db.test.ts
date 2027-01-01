import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { testKeysIn } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrokerClient } from './base/broker/client.ts';
import { overSocket } from './base/broker/socket-exchange.ts';
import { startWatchdog } from './base/broker/watchdog.ts';
import { startBroker } from './start-broker.ts';

// The other tests run the broker as a process of its own, with the real watchdog.
vi.mock('./base/broker/watchdog.ts', () => ({
  startWatchdog: vi.fn(() => ({ stop: async () => undefined })),
}));

const MAIN = join(import.meta.dirname, 'main.ts');
const KEK = randomBytes(32).toString('base64');

let test: TestDatabase;
let dir: string;
let socket: string;
let mediaKeysDir: string;
let children: ChildProcess[] = [];

beforeAll(async () => {
  test = await startTestDatabase();
});

afterAll(async () => {
  await test?.stop();
});

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kb-'));
  socket = join(dir, 'broker.sock');
  mediaKeysDir = await testKeysIn(dir);
});

afterEach(async () => {
  for (const child of children) child.kill('SIGKILL');
  children = [];
  await rm(dir, { recursive: true, force: true });
});

function launch(env: Record<string, string> = {}): { child: ChildProcess; output: () => string } {
  let output = '';
  const child = spawn(process.execPath, [MAIN, '--role=broker'], {
    env: {
      KRONAUT_PUBLIC_URL: 'https://app.example.test',
      KRONAUT_MEDIA_URL: 'https://media.example.test',
      KRONAUT_BROKER_DATABASE_URL: test.brokerUrl,
      KRONAUT_BROKER_SOCKET: socket,
      KRONAUT_BROKER_PROBE_SOCKET: join(dir, 'probe.sock'),
      KRONAUT_KEK_1: KEK,
      KRONAUT_MEDIA_KEYS_DIR: mediaKeysDir,
      ...env,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  child.stdout?.on('data', (chunk: Buffer) => {
    output += chunk.toString('utf8');
  });
  children.push(child);
  return { child, output: () => output };
}

const client = () => createBrokerClient(overSocket(socket));

async function answering(): Promise<void> {
  await vi.waitFor(
    async () => expect(await client().call('ping', {})).toMatchObject({ kind: 'answer' }),
    { timeout: 20_000, interval: 100 },
  );
}

async function refusesLogin(url: string, fault = ''): Promise<void> {
  const { child, output } = launch({ KRONAUT_BROKER_DATABASE_URL: url });
  expect(await once(child, 'exit')).toEqual([1, null]);
  expect(output()).toContain('must be a login of kronaut_broker alone');
  expect(output()).toContain(fault);
  expect(existsSync(socket)).toBe(false);
}

describe('the broker process', () => {
  it('answers with its own login, without the instance secret, and stops on SIGTERM', async () => {
    const { child } = launch();
    await answering();
    child.kill('SIGTERM');
    expect(await once(child, 'exit')).toEqual([0, null]);
    expect(existsSync(socket)).toBe(false);
    expect(await client().call('ping', {})).toEqual({ kind: 'not_started' });
  });

  it('starts again on the socket a crash left behind', async () => {
    const { child } = launch();
    await answering();
    child.kill('SIGKILL');
    await once(child, 'exit');
    expect(existsSync(socket)).toBe(true);
    expect(await client().call('ping', {})).toEqual({ kind: 'not_started' });
    launch();
    await answering();
  });

  it.each(['appUrl', 'ownerUrl', 'operatorUrl'] as const)('refuses to run on %s', (login) =>
    refusesLogin(test[login]),
  );

  const LOGIN = 'kronaut_broker_login';
  it.each([
    [
      'its login is in another role',
      'it is in another role',
      `grant kronaut_operator to ${LOGIN}`,
      `revoke kronaut_operator from ${LOGIN}`,
    ],
    [
      'its login may replicate',
      'such as superuser or replication',
      `alter role ${LOGIN} replication`,
      `alter role ${LOGIN} noreplication`,
    ],
    [
      'its login has a grant',
      'grants or objects of its own',
      `grant select on users to ${LOGIN}`,
      `revoke select on users from ${LOGIN}`,
    ],
    [
      'its role is a superuser',
      'such as superuser or replication',
      'alter role kronaut_broker superuser',
      'alter role kronaut_broker nosuperuser',
    ],
    [
      'its role bypasses RLS',
      'such as superuser or replication',
      'alter role kronaut_broker bypassrls',
      'alter role kronaut_broker nobypassrls',
    ],
    [
      'its login may pass its role on',
      'it may pass kronaut_broker on',
      `grant kronaut_broker to ${LOGIN} with admin option`,
      `revoke admin option for kronaut_broker from ${LOGIN}`,
    ],
    [
      'the app is in its login',
      'another role can act as kronaut_broker',
      `grant ${LOGIN} to kronaut_app_login`,
      `revoke ${LOGIN} from kronaut_app_login`,
    ],
    [
      'the app is in its role',
      'another role can act as kronaut_broker',
      'grant kronaut_broker to kronaut_app_login',
      'revoke kronaut_broker from kronaut_app_login',
    ],
    [
      'the app acts as a superuser that owns the database',
      'another role can act as kronaut_broker: kronaut_app_login',
      'grant test to kronaut_app_login',
      'revoke test from kronaut_app_login',
    ],
    [
      'the app is a superuser',
      'another role can act as kronaut_broker: kronaut_app_login',
      'alter role kronaut_app_login superuser',
      'alter role kronaut_app_login nosuperuser',
    ],
    [
      'the operator acts as a superuser that does not own the database',
      'another role can act as kronaut_broker: kronaut_operator, kronaut_operator_login',
      'create role second_admin superuser; grant second_admin to kronaut_operator',
      'drop role second_admin',
    ],
    [
      'the role of the app is a superuser',
      'another role can act as kronaut_broker: kronaut_app, kronaut_app_login',
      'alter role kronaut_app superuser',
      'alter role kronaut_app nosuperuser',
    ],
    ...['pg_execute_server_program', 'pg_write_server_files'].map((power) => [
      `the app is in ${power}`,
      'another role can act as kronaut_broker: kronaut_app_login',
      `grant ${power} to kronaut_app_login`,
      `revoke ${power} from kronaut_app_login`,
    ]),
    [
      'the app acts as the owner',
      'another role can act as kronaut_broker: kronaut_app_login',
      `create role rented_owner; grant kronaut_broker to rented_owner;
       alter database test owner to rented_owner; grant rented_owner to kronaut_app_login`,
      'alter database test owner to test; drop role rented_owner',
    ],
  ])('refuses to run when %s', async (_name, fault, weaken, repair) => {
    const owner = createDatabase({ connectionString: test.ownerUrl });
    const run = (statement: string) =>
      owner.withActor({ kind: 'cli' }, (trx) => sql.raw(statement).execute(trx));
    try {
      await run(weaken);
      await refusesLogin(test.brokerUrl, fault);
    } finally {
      await run(repair);
      await owner.destroy();
    }
  });

  it('runs on a rented database, where an admin is in the role of an owner without superuser', async () => {
    const owner = createDatabase({ connectionString: test.ownerUrl });
    const run = (statement: string) =>
      owner.withActor({ kind: 'cli' }, (trx) => sql.raw(statement).execute(trx));
    try {
      await run(`create role rented_owner; grant kronaut_broker to rented_owner;
        alter database test owner to rented_owner;
        create role rented_admin login createrole; grant rented_owner to rented_admin`);
      launch();
      await answering();
    } finally {
      await run(
        `alter database test owner to test; drop role rented_admin; drop role rented_owner`,
      );
      await owner.destroy();
    }
  });

  it('runs when an administrator has a login of their own in a second superuser', async () => {
    const owner = createDatabase({ connectionString: test.ownerUrl });
    const run = (statement: string) =>
      owner.withActor({ kind: 'cli' }, (trx) => sql.raw(statement).execute(trx));
    try {
      await run(`create role second_admin superuser; create role alice login;
        grant second_admin to alice; grant kronaut_broker to second_admin`);
      launch();
      await answering();
    } finally {
      await run('drop role alice; drop role second_admin');
      await owner.destroy();
    }
  });

  it('refuses to run on the owner login that only acts as the broker', async () => {
    await refusesLogin(`${test.ownerUrl}?options=${encodeURIComponent(`-c role=${LOGIN}`)}`);
  });

  it('is watched over a socket that a full shared one leaves free', async () => {
    const probeSocket = join(dir, 'probe.sock');
    const url = new URL('https://app.example.test');
    const broker = await startBroker(
      {
        databaseUrl: test.brokerUrl,
        socket,
        probeSocket,
        logLevel: 'silent',
        publicUrl: url,
        mediaUrl: url,
        dataDir: dir,
        mediaKeysDir,
      },
      { logger: pino({ level: 'silent' }), env: { KRONAUT_KEK_1: KEK } },
    );
    const held = await Promise.all(
      Array.from({ length: 64 }, async () => {
        const caller = connect({ path: socket });
        await once(caller, 'connect');
        return caller;
      }),
    );
    try {
      expect(startWatchdog).toHaveBeenCalledExactlyOnceWith({ path: probeSocket });
      expect(await client().call('ping', {})).toEqual({ kind: 'unknown' });
      expect(await createBrokerClient(overSocket(probeSocket)).call('ping', {})).toMatchObject({
        kind: 'answer',
      });
    } finally {
      for (const caller of held) caller.destroy();
      await broker.stop();
    }
  });

  it('refuses to run without a key-encryption key', async () => {
    const { child } = launch({ KRONAUT_KEK_1: '' });
    expect(await once(child, 'exit')).toEqual([1, null]);
  });
});

describe('a call inside a transaction', () => {
  it('throws before anything is sent', async () => {
    const db = createDatabase({ connectionString: test.appUrl });
    const sent = vi.fn(overSocket(socket));
    const broker = createBrokerClient(sent);
    const call = () => broker.call('ping', {});
    try {
      await expect(db.withActor({ kind: 'system' }, call)).rejects.toThrow('inside a database');
      const workspace = '01900000-0000-7000-8000-000000000001';
      await expect(db.withTenant(workspace, { kind: 'system' }, call)).rejects.toThrow(
        'inside a database',
      );
      expect(sent).not.toHaveBeenCalled();
      expect(await call()).toEqual({ kind: 'not_started' });
    } finally {
      await db.destroy();
    }
  });
});
