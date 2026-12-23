import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrokerClient } from './base/broker/client.ts';
import { overSocket } from './base/broker/socket-exchange.ts';

const MAIN = join(import.meta.dirname, 'main.ts');
const KEK = randomBytes(32).toString('base64');

let test: TestDatabase;
let dir: string;
let socket: string;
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
      KRONAUT_KEK_1: KEK,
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

  it.each(['appUrl', 'ownerUrl', 'operatorUrl'] as const)('refuses to run on %s', async (login) => {
    const { child, output } = launch({ KRONAUT_BROKER_DATABASE_URL: test[login] });
    expect(await once(child, 'exit')).toEqual([1, null]);
    expect(output()).toContain('must be a login of kronaut_broker alone');
    expect(existsSync(socket)).toBe(false);
  });

  it('refuses to run on its own login once that holds another role too', async () => {
    const owner = createDatabase({ connectionString: test.ownerUrl });
    const run = (statement: string) =>
      owner.withActor({ kind: 'cli' }, (trx) => sql.raw(statement).execute(trx));
    try {
      await run('grant kronaut_operator to kronaut_broker_login');
      const { child, output } = launch();
      expect(await once(child, 'exit')).toEqual([1, null]);
      expect(output()).toContain('must be a login of kronaut_broker alone');
    } finally {
      await run('revoke kronaut_operator from kronaut_broker_login');
      await owner.destroy();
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
