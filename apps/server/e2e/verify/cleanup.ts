import { setTimeout as sleep } from 'node:timers/promises';
import { sendSignal } from './shutdown.ts';
import { isAlive } from './state.ts';
import { advice, cleanupAction, readStatus } from './status.ts';
import { forgetFiles, releaseInstance, stopInstance } from './stop.ts';

const GRACE_MS = 15_000;

async function waitForExit(pid: number): Promise<boolean> {
  for (let waited = 0; waited < GRACE_MS; waited += 250) {
    if (!isAlive(pid)) return true;
    await sleep(250);
  }
  return !isAlive(pid);
}

async function main(): Promise<string> {
  const forget = process.argv.includes('--forget');
  const status = await readStatus();
  const action = cleanupAction(status, forget);
  if (action === 'leave') return advice(status);
  if (action === 'stop' && status.kind === 'running') {
    return stopInstance(status.state.pid, {
      signal: (pid, name) => sendSignal(pid, name),
      waitForExit,
      release: (pid) => releaseInstance(pid),
    });
  }
  forgetFiles(forget);
  return forget
    ? 'forgot the state and lock files; no process was signalled'
    : 'removed the state and lock files; no process was signalled';
}

process.stdout.write(`${await main()}\n`);
