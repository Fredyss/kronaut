import { Worker } from 'node:worker_threads';

export const MAX_CONCURRENT_IMAGE_WORKERS = 2;

interface Lane {
  readonly workers: number;
  running: number;
  readonly waiting: (() => void)[];
}

// Drawings queue in a lane of their own, so an upload never waits for them.
const LANES = {
  upload: { workers: MAX_CONCURRENT_IMAGE_WORKERS, running: 0, waiting: [] },
  brand: { workers: 1, running: 0, waiting: [] },
} satisfies Record<string, Lane>;

function acquire(lane: Lane, signal: AbortSignal | undefined): Promise<void> {
  if (lane.running < lane.workers) {
    lane.running++;
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const enter = () => {
      signal?.removeEventListener('abort', leave);
      resolve();
    };
    const leave = () => {
      lane.waiting.splice(lane.waiting.indexOf(enter), 1);
      reject(signal?.reason);
    };
    lane.waiting.push(enter);
    signal?.addEventListener('abort', leave, { once: true });
  });
}

function release(lane: Lane): void {
  const next = lane.waiting.shift();
  if (next === undefined) lane.running--;
  else next();
}

export interface WorkerRun {
  readonly url: URL;
  readonly name: string;
  readonly lane: keyof typeof LANES;
  readonly data: unknown;
  readonly transfer?: ArrayBuffer[];
  readonly timeoutMs?: number;
  readonly maxWaiting?: number;
  readonly signal?: AbortSignal | undefined;
}

export class ImageWorkersBusyError extends Error {}

export class ImageWorkerLateError extends ImageWorkersBusyError {}

function start<Reply>(run: WorkerRun): Promise<Reply> {
  return new Promise((resolve, reject) => {
    let timer: NodeJS.Timeout | undefined;
    let settled = false;
    let late = false;
    const settle = (finish: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      finish();
    };
    const worker = new Worker(run.url, {
      workerData: run.data,
      transferList: run.transfer ?? [],
    });
    const stop = () => void worker.terminate();
    run.signal?.addEventListener('abort', stop, { once: true });
    if (run.timeoutMs !== undefined) {
      timer = setTimeout(() => {
        late = true;
        void worker.terminate();
      }, run.timeoutMs);
    }
    worker.once('message', (reply: Reply) => {
      settle(() => resolve(reply));
      void worker.terminate();
    });
    worker.once('error', (error) => {
      settle(() => reject(new Error(`${run.name} worker failed`, { cause: error })));
    });
    worker.once('exit', (code) => {
      run.signal?.removeEventListener('abort', stop);
      settle(() =>
        reject(
          late
            ? new ImageWorkerLateError(`the ${run.name} worker took too long`)
            : new Error(`${run.name} worker exited with code ${code} without a result`),
        ),
      );
    });
  });
}

export async function runImageWorker<Reply>(run: WorkerRun): Promise<Reply> {
  run.signal?.throwIfAborted();
  const lane: Lane = LANES[run.lane];
  if (lane.waiting.length >= (run.maxWaiting ?? Infinity)) {
    throw new ImageWorkersBusyError(`too many images wait for the ${run.name} worker`);
  }
  await acquire(lane, run.signal);
  try {
    return await start<Reply>(run);
  } finally {
    release(lane);
  }
}
