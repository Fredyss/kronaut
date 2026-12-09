import { setTimeout as sleep } from 'node:timers/promises';
import { Temporal } from 'temporal-polyfill';
import { dropLaunchLock, heldLaunch } from './lock.ts';
import { clearState, isAlive, readLiveState } from './state.ts';

const GRACE_MS = 15_000;

async function waitForExit(pid: number): Promise<boolean> {
  for (let waited = 0; waited < GRACE_MS; waited += 250) {
    if (!isAlive(pid)) return true;
    await sleep(250);
  }
  return !isAlive(pid);
}

function signal(pid: number, name: NodeJS.Signals): 'sent' | 'gone' | 'not-ours' {
  try {
    process.kill(pid, name);
    return 'sent';
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ESRCH' ? 'gone' : 'not-ours';
  }
}

async function stop(pid: number): Promise<{ readonly stopped: boolean; readonly text: string }> {
  const term = signal(pid, 'SIGTERM');
  if (term === 'gone') return { stopped: true, text: `pid ${pid} had already exited` };
  if (term === 'not-ours') {
    return {
      stopped: false,
      text: `pid ${pid} can't be signalled from here; stop it with Ctrl-C where launch runs, then run cleanup again`,
    };
  }
  if (await waitForExit(pid)) return { stopped: true, text: `stopped pid ${pid}` };
  signal(pid, 'SIGKILL');
  return {
    stopped: true,
    text: `pid ${pid} ignored SIGTERM and was killed; its test database container is left for Docker to reap`,
  };
}

async function main(): Promise<string> {
  const read = await readLiveState();
  if (read.kind !== 'running') {
    const starting = heldLaunch(Temporal.Now.instant().epochMilliseconds);
    if (starting !== null) {
      return `a launch (pid ${starting.pid}) is still starting; wait for its ready line, or stop it with Ctrl-C`;
    }
    clearState();
    dropLaunchLock();
    return read.kind === 'none'
      ? 'nothing to clean up'
      : 'removed a stale state file; no process was signalled';
  }
  const outcome = await stop(read.state.pid);
  if (!outcome.stopped) return outcome.text;
  clearState();
  dropLaunchLock();
  return `${outcome.text}; evidence kept in .verify/evidence`;
}

process.stdout.write(`${await main()}\n`);
