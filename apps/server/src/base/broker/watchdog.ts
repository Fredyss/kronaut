import { Worker } from 'node:worker_threads';

export interface WatchdogOptions {
  readonly path: string;
  readonly everyMs?: number;
  readonly misses?: number;
}

const EVERY_MS = 15_000;
const MISSES = 4;

export function startWatchdog({ path, everyMs = EVERY_MS, misses = MISSES }: WatchdogOptions): {
  stop(): Promise<void>;
} {
  const thread = new Worker(new URL('./watchdog-thread.ts', import.meta.url), {
    workerData: { path, everyMs, misses },
  });
  return {
    async stop() {
      await thread.terminate();
    },
  };
}
