import { type ChildProcess, fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring } from '@kronaut/credentials';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrokerClient } from '../../base/broker/client.ts';
import { type BrokerListener, listenOnSocket } from '../../base/broker/listener.ts';
import { overSocket } from '../../base/broker/socket-exchange.ts';
import { reapLeases } from '../../steps/publish/sweeps.ts';
import { runPublish } from '../../steps/publish/task.ts';
import {
  deps,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import { runVerify } from '../../steps/publish/verify/verify.ts';
import { testDispatch } from '../../testing/broker.ts';
import { publicSteps, record } from './testing.ts';

const SCRIPT = new URL('testing/killed-process.ts', import.meta.url).pathname;
const KEY = randomBytes(32);
const FOUND = { kind: 'found', remoteId: 'r-1' } as const;

let test: TestDatabase;
let folder: string;
let socket: string;
let ledger: string;
let brokerDb: Database;
let children: ChildProcess[] = [];

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-killed', createKeyring(new Map([[1, KEY]])));
  fake.configure({ mode: 'deterministic_id', windowMs: 60_000, poll: false });
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
});

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), 'kr-'));
  socket = join(folder, 's');
  ledger = join(folder, 'ledger');
});

afterEach(async () => {
  for (const child of children) child.kill('SIGKILL');
  children = [];
  await rm(folder, { recursive: true });
});

afterAll(async () => {
  await brokerDb?.destroy();
  await stopHarness();
  await test?.stop();
});

function start(...args: string[]): ChildProcess {
  const child = fork(SCRIPT, args, { env: { ...process.env, TEST_KEY: KEY.toString('hex') } });
  children.push(child);
  return child;
}

function destination(seeded: Seeded) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'remote_id'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

const due = (seeded: Seeded) =>
  updateDestination(seeded, sql`run_at = now() - interval '1 second'`);

describe('the broker is killed', () => {
  async function killedAt(point: 'before' | 'after') {
    const seeded = await seed();
    const child = start('broker', test.brokerUrl, socket, point, ledger);
    await once(child, 'message');
    const died = once(child, 'exit');
    const broker = createBrokerClient(overSocket(socket));
    await runPublish({ ...deps, broker }, { workspaceId, id: seeded.destinationId });
    await died;
    return seeded;
  }

  it('before a send has started: the post goes out later, once', async () => {
    const seeded = await killedAt('before');
    expect(await record(seeded)).toMatchObject({ state: 'ready', send_id: null });
    expect(await destination(seeded)).toMatchObject({
      state: 'retry_wait',
      state_reason: 'interrupted_safe',
    });
    await due(seeded);
    fake.script({ kind: 'publish', remoteId: 'r-1' });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({ state: 'published', remote_id: 'r-1' });
  });

  it('after it: the post is checked and never sent again', async () => {
    const seeded = await killedAt('after');
    expect(await readFile(ledger, 'utf8')).toBe('sent\n');
    expect(await record(seeded)).toMatchObject({ state: 'open' });
    expect(await destination(seeded)).toMatchObject({
      state: 'verifying',
      state_reason: 'interrupted_after_send',
    });
    const before = publicSteps();
    await due(seeded);
    await publish(seeded);
    fake.scriptVerify(FOUND);
    await runVerify(deps, { workspaceId, id: seeded.destinationId });
    expect(await destination(seeded)).toMatchObject({ state: 'published', remote_id: 'r-1' });
    expect(publicSteps()).toBe(before);
  });
});

describe('the worker is killed', () => {
  let listener: BrokerListener;

  afterEach(() => listener.stop());

  async function killedAt(point: 'beforePublic' | 'afterPublic') {
    const seeded = await seed();
    const keyring = createKeyring(new Map([[1, KEY]]));
    listener = await listenOnSocket(
      socket,
      testDispatch(brokerDb, { keyring, providers: deps.providers }),
    );
    const child = start('worker', test.appUrl, socket, workspaceId, seeded.destinationId);
    const died = once(child, 'exit');
    const kill = async (): Promise<void> => {
      child.kill('SIGKILL');
      await died;
      // The broker hears of it when the socket closes.
      await new Promise((resolve) => setTimeout(resolve, 50));
    };
    fake.script({ kind: 'publish', remoteId: 'r-1', [point]: kill });
    await died;
    expect(await destination(seeded)).toMatchObject({ state: 'publishing' });
    return seeded;
  }

  async function reap(seeded: Seeded): Promise<void> {
    await updateDestination(seeded, sql`lease_until = now() - interval '1 hour'`);
    await reapLeases(deps);
  }

  it('before a send has started: the post goes out later, once', async () => {
    const before = publicSteps();
    const seeded = await killedAt('beforePublic');
    await vi.waitFor(() => expect(fake.calls.at(-1)?.events).toContain('refused'));
    expect(await record(seeded)).toMatchObject({ state: 'ready', send_id: null });
    await reap(seeded);
    expect(await destination(seeded)).toMatchObject({
      state: 'retry_wait',
      state_reason: 'interrupted_safe',
    });
    await due(seeded);
    fake.script({ kind: 'publish', remoteId: 'r-1' });
    await publish(seeded);
    expect(await destination(seeded)).toMatchObject({ state: 'published' });
    expect(publicSteps()).toBe(before + 1);
  });

  it('after it: the broker records the result, which publishes the post', async () => {
    const before = publicSteps();
    const seeded = await killedAt('afterPublic');
    await vi.waitFor(async () =>
      expect(await record(seeded)).toMatchObject({ state: 'confirmed' }),
    );
    await reap(seeded);
    expect(await destination(seeded)).toMatchObject({ state: 'published', remote_id: 'r-1' });
    expect(publicSteps()).toBe(before + 1);
  });
});
