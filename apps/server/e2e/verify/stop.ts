import { dropLaunchLock, releaseLaunch } from './lock.ts';
import type { SignalOutcome } from './shutdown.ts';
import { forgetState, isAlive, releaseState, VERIFY_DIR } from './state.ts';

export interface StopDeps {
  readonly signal: (pid: number, name: 'SIGTERM' | 'SIGKILL') => SignalOutcome;
  readonly waitForExit: (pid: number) => Promise<boolean>;
  readonly release: (pid: number) => void;
}

export function forgetFiles(forget: boolean, dir = VERIFY_DIR, alive = isAlive): void {
  forgetState(dir, alive);
  dropLaunchLock(dir, forget ? () => false : alive);
}

export function releaseInstance(pid: number, dir = VERIFY_DIR): void {
  releaseState(pid, dir);
  releaseLaunch(pid, dir);
}

export async function stopInstance(pid: number, deps: StopDeps): Promise<string> {
  const term = deps.signal(pid, 'SIGTERM');
  if (term === 'not-ours') {
    return `pid ${pid} can't be signalled from here; stop it with Ctrl-C where launch runs, then run cleanup again`;
  }
  if (term === 'gone') {
    deps.release(pid);
    return `pid ${pid} had already exited`;
  }
  const exited = await deps.waitForExit(pid);
  if (!exited) {
    deps.signal(pid, 'SIGKILL');
    if (!(await deps.waitForExit(pid))) {
      return `pid ${pid} survived SIGKILL; its files are kept. Run cleanup again once it is gone`;
    }
  }
  deps.release(pid);
  if (exited) return `stopped pid ${pid}; evidence kept in .verify/evidence`;
  return `pid ${pid} ignored SIGTERM and was killed; its test database container is left for Docker to reap`;
}
