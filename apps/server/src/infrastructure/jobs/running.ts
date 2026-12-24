import type { Server } from 'node:http';
import type { Database } from '@kronaut/db';
import type { Mailer } from '@kronaut/egress/smtp';
import type { Runner } from 'graphile-worker';
import type { AccessVerifier } from '../../base/http/caller/access.ts';
import { drain } from '../../base/http/listen.ts';
import type { Heartbeat } from './heartbeat.ts';
import type { LockSweep } from './job-locks.ts';
import { stopRunner } from './stop-runner.ts';

export interface Running {
  heartbeat: Heartbeat | null;
  lockSweep: LockSweep | null;
  runner: Runner | null;
  runnerStopped: boolean;
  poolDraining: boolean;
  stopping: boolean;
  http: Server | null;
  access: AccessVerifier | null;
  mailer: Mailer | null;
  apiMailer: Mailer | null;
}

export function notRunning(): Running {
  return {
    heartbeat: null,
    lockSweep: null,
    runner: null,
    runnerStopped: false,
    poolDraining: false,
    stopping: false,
    http: null,
    access: null,
    mailer: null,
    apiMailer: null,
  };
}

export async function stopAll(db: Database, state: Running): Promise<void> {
  state.stopping = true;
  state.access?.stop();
  try {
    const { heartbeat, http, lockSweep, runner } = state;
    const steps = await Promise.allSettled([
      lockSweep?.stop(),
      http === null ? undefined : drain(http),
      runner === null ? undefined : stopRunner(state, runner),
    ]);
    // a draining worker still holds its locks, so its heartbeat has to outlive the runner
    const expired = await Promise.allSettled([heartbeat?.stop()]);
    const failed = [...steps, ...expired].find(
      (step): step is PromiseRejectedResult => step.status === 'rejected',
    );
    if (failed !== undefined) throw failed.reason;
  } finally {
    state.mailer?.close();
    state.apiMailer?.close();
    await db.destroy();
  }
}
