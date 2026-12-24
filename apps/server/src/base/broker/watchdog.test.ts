import { type ChildProcess, spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = join(import.meta.dirname, 'testing/hanging-broker.ts');

let dir: string;
let child: ChildProcess;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kb-'));
});

afterEach(() => {
  child.kill('SIGKILL');
  rmSync(dir, { recursive: true, force: true });
});

async function start(mode: string): Promise<void> {
  child = spawn(process.execPath, [SCRIPT, join(dir, 'b.sock'), mode], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  if (child.stdout === null) throw new Error('no stdout');
  await once(child.stdout, 'data');
}

describe('the watchdog', () => {
  it('ends a process whose event loop hangs, and it can start again on the same socket', async () => {
    await start('hang');
    const [, signal] = await once(child, 'exit');
    expect(signal).toBe('SIGKILL');
    expect(existsSync(join(dir, 'b.sock'))).toBe(true);
    await start('hang');
  }, 30_000);

  it('leaves a process that answers alone', async () => {
    await start('answer');
    await sleep(2_000);
    expect(child.exitCode).toBeNull();
    expect(child.signalCode).toBeNull();
  }, 30_000);
});
