import { Worker } from 'node:worker_threads';
import type {
  ReencodedImage,
  ReencodeErrorKind,
  ReencodeFormat,
  ReencodeJob,
  ReencodeReply,
  ReencodeShape,
} from './reencode-protocol.ts';

export const MAX_CONCURRENT_REENCODES = 2;

export class ReencodeError extends Error {
  readonly kind: ReencodeErrorKind;

  constructor(kind: ReencodeErrorKind, message: string) {
    super(message);
    this.name = 'ReencodeError';
    this.kind = kind;
  }
}

const WORKER_URL = new URL('./reencode-worker.ts', import.meta.url);

let running = 0;
const waiting: (() => void)[] = [];

function acquire(signal: AbortSignal | undefined): Promise<void> {
  if (running < MAX_CONCURRENT_REENCODES) {
    running++;
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const enter = () => {
      signal?.removeEventListener('abort', leave);
      resolve();
    };
    const leave = () => {
      waiting.splice(waiting.indexOf(enter), 1);
      reject(signal?.reason);
    };
    waiting.push(enter);
    signal?.addEventListener('abort', leave, { once: true });
  });
}

function release(): void {
  const next = waiting.shift();
  if (next === undefined) running--;
  else next();
}

export interface ReencodeOptions extends ReencodeShape {
  readonly signal?: AbortSignal;
}

export async function reencodeImage(
  bytes: Uint8Array,
  format: ReencodeFormat,
  { signal, ...shape }: ReencodeOptions = {},
): Promise<ReencodedImage> {
  signal?.throwIfAborted();
  await acquire(signal);
  try {
    return await runWorker(bytes, format, { ...shape, ...(signal && { signal }) });
  } finally {
    release();
  }
}

function runWorker(
  bytes: Uint8Array,
  format: ReencodeFormat,
  { signal, ...shape }: ReencodeOptions,
): Promise<ReencodedImage> {
  const input = new Uint8Array(bytes);
  const job: ReencodeJob = { ...shape, bytes: input, format };
  return new Promise((resolve, reject) => {
    let settled = false;
    const worker = new Worker(WORKER_URL, { workerData: job, transferList: [input.buffer] });
    const stop = () => void worker.terminate();
    signal?.addEventListener('abort', stop, { once: true });
    worker.once('message', (reply: ReencodeReply) => {
      settled = true;
      void worker.terminate();
      if (reply.ok) resolve({ bytes: reply.bytes, width: reply.width, height: reply.height });
      else reject(new ReencodeError(reply.kind, reply.message));
    });
    worker.once('error', (error) => {
      if (settled) return;
      settled = true;
      reject(new Error('image re-encode worker failed', { cause: error }));
    });
    worker.once('exit', (code) => {
      signal?.removeEventListener('abort', stop);
      if (settled) return;
      settled = true;
      reject(new Error(`image re-encode worker exited with code ${code} without a result`));
    });
  });
}
