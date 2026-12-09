import { request } from '@playwright/test';
import { heldLaunch } from './lock.ts';
import { readState, type State, type StateRead } from './state.ts';

export type Status =
  | StateRead
  | { readonly kind: 'starting'; readonly pid: number }
  | { readonly kind: 'unanswered'; readonly state: State };

export async function classify(
  read: StateRead,
  startingPid: number | null,
  answers: (baseUrl: string) => Promise<boolean>,
): Promise<Status> {
  if (read.kind === 'none' && startingPid !== null) return { kind: 'starting', pid: startingPid };
  if (read.kind !== 'running') return read;
  return (await answers(read.state.baseUrl)) ? read : { kind: 'unanswered', state: read.state };
}

async function answersHealth(baseUrl: string): Promise<boolean> {
  const context = await request.newContext({ baseURL: baseUrl, timeout: 5_000 });
  try {
    return (await context.get('/healthz', { failOnStatusCode: false })).ok();
  } catch {
    return false;
  } finally {
    await context.dispose();
  }
}

export function readStatus(): Promise<Status> {
  const starting = heldLaunch();
  return classify(readState(), starting?.pid ?? null, answersHealth);
}

export function advice(status: Status): string {
  switch (status.kind) {
    case 'none':
      return 'no instance; run pnpm verify:launch';
    case 'starting':
      return `a launch (pid ${status.pid}) holds .verify/launch.lock and is starting; wait for its ready line. If pid ${status.pid} is no launch, run pnpm verify:cleanup --forget`;
    case 'broken':
      return `${status.reason}; run pnpm verify:cleanup --forget, then pnpm verify:launch`;
    case 'stale':
      return `the instance (pid ${status.state.pid}) is gone; run pnpm verify:cleanup, then pnpm verify:launch`;
    case 'unanswered':
      return `pid ${status.state.pid} is alive but nothing answers at ${status.state.baseUrl}; if it is the launch, send it SIGTERM (kill ${status.state.pid}, or Ctrl-C where it runs), otherwise run pnpm verify:cleanup --forget`;
    case 'running':
      return `an instance is running at ${status.state.baseUrl} (pid ${status.state.pid}); run pnpm verify:cleanup first`;
  }
}

export type CleanupAction = 'stop' | 'clear' | 'leave';

export function cleanupAction(status: Status, forget: boolean): CleanupAction {
  if (forget) return 'clear';
  if (status.kind === 'running') return 'stop';
  if (status.kind === 'starting' || status.kind === 'unanswered') return 'leave';
  return 'clear';
}
