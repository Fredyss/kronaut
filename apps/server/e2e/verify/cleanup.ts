import { setTimeout as sleep } from 'node:timers/promises';
import { clearState, isAlive, readState } from './state.ts';

const GRACE_MS = 15_000;

async function waitForExit(pid: number): Promise<boolean> {
  for (let waited = 0; waited < GRACE_MS; waited += 250) {
    if (!isAlive(pid)) return true;
    await sleep(250);
  }
  return !isAlive(pid);
}

async function main(): Promise<string> {
  const read = readState();
  if (read.kind === 'none') return 'nothing to clean up';
  if (read.kind !== 'running') {
    clearState();
    return 'removed a stale state file';
  }
  const { pid } = read.state;
  process.kill(pid, 'SIGTERM');
  if (!(await waitForExit(pid))) {
    process.kill(pid, 'SIGKILL');
    clearState();
    return `pid ${pid} ignored SIGTERM and was killed; its test database container may be left for Docker to reap`;
  }
  clearState();
  return `stopped pid ${pid}; evidence kept in .verify/evidence`;
}

process.stdout.write(`${await main()}\n`);
