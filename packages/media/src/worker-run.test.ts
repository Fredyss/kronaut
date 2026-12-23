import { describe, expect, it } from 'vitest';
import { ImageWorkersBusyError, runImageWorker } from './worker-run.ts';

const script = (code: string) =>
  new URL(
    `data:text/javascript,${encodeURIComponent(`import { parentPort } from 'node:worker_threads';${code}`)}`,
  );
const ENDLESS = { url: script('setInterval(() => {}, 1000);'), name: 'endless', data: null };
const QUICK = { url: script("parentPort.postMessage('done');"), name: 'quick', data: null };

describe('runImageWorker', () => {
  it('ends a worker past its time limit and gives its place to the next', async () => {
    const late = runImageWorker({ ...ENDLESS, lane: 'brand', timeoutMs: 200 });
    const next = runImageWorker({ ...QUICK, lane: 'brand' });
    await expect(late).rejects.toBeInstanceOf(ImageWorkersBusyError);
    expect(await next).toBe('done');
  });

  it('refuses past the queue limit, and never lets one lane hold up the other', async () => {
    const limited = { ...ENDLESS, lane: 'brand', timeoutMs: 600, maxWaiting: 1 } as const;
    const held = [runImageWorker(limited), runImageWorker(limited)];
    const settled = Promise.allSettled(held);
    await expect(runImageWorker(limited)).rejects.toBeInstanceOf(ImageWorkersBusyError);
    const started = performance.now();
    expect(await runImageWorker({ ...QUICK, lane: 'upload' })).toBe('done');
    expect(performance.now() - started).toBeLessThan(600);
    await settled;
  });
});
