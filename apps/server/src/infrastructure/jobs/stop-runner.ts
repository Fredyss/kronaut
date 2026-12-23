import type { Runner } from 'graphile-worker';

export interface RunnerState {
  readonly runnerStopped: boolean;
  readonly poolDraining: boolean;
}

export async function stopRunner(state: RunnerState, jobs: Runner): Promise<void> {
  try {
    // on a pool that is already draining, stop() ends the queue's pg pool under its in-flight jobs
    if (!state.runnerStopped && !state.poolDraining) await jobs.stop();
  } finally {
    await jobs.promise;
  }
}
