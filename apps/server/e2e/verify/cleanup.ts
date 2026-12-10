import { setTimeout as sleep } from 'node:timers/promises';
import { dropLaunchLock, releaseLaunch } from './lock.ts';
import { sendSignal } from './shutdown.ts';
import { forgetState, isAlive, releaseState } from './state.ts';
import { advice, cleanupAction, readStatus } from './status.ts';

const GRACE_MS = 15_000;

async function waitForExit(pid: number): Promise<boolean> {
  for (let waited = 0; waited < GRACE_MS; waited += 250) {
    if (!isAlive(pid)) return true;
    await sleep(250);
  }
  return !isAlive(pid);
}

function forgetAll(forget: boolean): void {
  forgetState();
  dropLaunchLock(undefined, forget ? undefined : isAlive);
}

function releaseAll(pid: number): void {
  releaseState(pid);
  releaseLaunch(pid);
}

async function stop(pid: number): Promise<string> {
  const term = sendSignal(pid, 'SIGTERM');
  if (term === 'not-ours') {
    return `pid ${pid} can't be signalled from here; stop it with Ctrl-C where launch runs, then run cleanup again`;
  }
  if (term === 'gone') {
    releaseAll(pid);
    return `pid ${pid} had already exited`;
  }
  const exited = await waitForExit(pid);
  if (!exited) {
    sendSignal(pid, 'SIGKILL');
    if (!(await waitForExit(pid))) {
      return `pid ${pid} survived SIGKILL; its files are kept. Run cleanup again once it is gone`;
    }
  }
  releaseAll(pid);
  if (exited) return `stopped pid ${pid}; evidence kept in .verify/evidence`;
  return `pid ${pid} ignored SIGTERM and was killed; its test database container is left for Docker to reap`;
}

async function main(): Promise<string> {
  const forget = process.argv.includes('--forget');
  const status = await readStatus();
  const action = cleanupAction(status, forget);
  if (action === 'leave') return advice(status);
  if (action === 'stop' && status.kind === 'running') return stop(status.state.pid);
  forgetAll(forget);
  return forget
    ? 'forgot the state and lock files; no process was signalled'
    : 'removed the state and lock files; no process was signalled';
}

process.stdout.write(`${await main()}\n`);
