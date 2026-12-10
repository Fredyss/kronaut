import { describe, expect, it } from 'vitest';
import { sendSignal, shutdownOnce, signalHandler } from './shutdown.ts';

describe('shutdownOnce', () => {
  it('stops the instance once when a signal and a failed sign-in both shut down', async () => {
    let stops = 0;
    let releases = 0;
    const shutdown = shutdownOnce(
      Promise.resolve({
        stop: async () => {
          stops += 1;
        },
      }),
      () => {
        releases += 1;
      },
    );
    await Promise.all([shutdown(), shutdown()]);
    expect([stops, releases]).toEqual([1, 1]);
  });

  it('still releases when the boot failed', async () => {
    let released = false;
    await shutdownOnce(Promise.reject(new Error('no docker')), () => {
      released = true;
    })();
    expect(released).toBe(true);
  });

  it('releases and reports a failed stop', async () => {
    let released = false;
    const shutdown = shutdownOnce(
      Promise.resolve({
        stop: async () => {
          throw new Error('container hung');
        },
      }),
      () => {
        released = true;
      },
    );
    await expect(shutdown()).rejects.toThrow('container hung');
    expect(released).toBe(true);
  });
});

describe('sendSignal', () => {
  const failing = (code: string) => () => {
    throw Object.assign(new Error(code), { code });
  };

  it('maps a gone process and a foreign one instead of throwing', () => {
    expect(sendSignal(1, 'SIGTERM', () => undefined)).toBe('sent');
    expect(sendSignal(1, 'SIGTERM', failing('ESRCH'))).toBe('gone');
    expect(sendSignal(1, 'SIGTERM', failing('EPERM'))).toBe('not-ours');
  });
});

describe('signalHandler', () => {
  it('shuts down on the first signal and exits at once on the second', async () => {
    const exits: number[] = [];
    let release = (): void => undefined;
    const pending = new Promise<void>((done) => {
      release = done;
    });
    const handler = signalHandler(
      () => pending,
      (code) => exits.push(code),
      () => undefined,
    );
    const first = handler();
    await handler();
    expect(exits).toEqual([130]);
    release();
    await first;
    expect(exits).toEqual([130, 0]);
  });
});
