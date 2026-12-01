import { Dispatcher } from 'undici';
import { describe, expect, it } from 'vitest';
import { createHttpClient } from './client.ts';
import type { EgressPolicy } from './policy.ts';
import { MAX_REQUEST_TIMEOUT_MS, requestTimeout } from './request-timeout.ts';
import { agent, clientWith, expectEgress, ORIGIN, useMockAgent } from './testing.ts';

useMockAgent();

class SpyDispatcher extends Dispatcher {
  readonly seen: Dispatcher.DispatchOptions[] = [];

  override dispatch(
    options: Dispatcher.DispatchOptions,
    handler: Dispatcher.DispatchHandler,
  ): boolean {
    this.seen.push(options);
    return agent.dispatch(options, handler);
  }
}

function spyClient(overrides: Partial<EgressPolicy> = {}) {
  const dispatcher = new SpyDispatcher();
  const client = createHttpClient(
    {
      allowedHosts: ['api.example.com'],
      maxResponseBytes: 1024,
      timeoutMs: 30_000,
      maxRedirects: 3,
      ...overrides,
    },
    { dispatcher },
  );
  return { client, seen: dispatcher.seen };
}

function slow(delayMs: number): void {
  agent
    .get(ORIGIN)
    .intercept({ path: '/upload', method: 'POST' })
    .reply(200, 'sent')
    .delay(delayMs);
}

describe('per-request timeout', () => {
  it('extends the deadline for one request', async () => {
    slow(150);
    const client = clientWith({ timeoutMs: 50 });
    const response = await client.request(`${ORIGIN}/upload`, { method: 'POST', timeoutMs: 2000 });
    expect(await response.text()).toBe('sent');
  });

  it('keeps the policy deadline for requests without an override', async () => {
    slow(150);
    await expectEgress(
      clientWith({ timeoutMs: 50 }).request(`${ORIGIN}/upload`, { method: 'POST' }),
      'timeout',
    );
  });

  it('never shortens the policy deadline', async () => {
    slow(80);
    const client = clientWith({ timeoutMs: 2000 });
    const response = await client.request(`${ORIGIN}/upload`, { method: 'POST', timeoutMs: 10 });
    expect(await response.text()).toBe('sent');
  });

  it('passes the extended timeout to the socket header and body timers', async () => {
    slow(1);
    const { client, seen } = spyClient();
    await client.request(`${ORIGIN}/upload`, { method: 'POST', timeoutMs: 120_000 });
    expect(seen[0]).toMatchObject({ headersTimeout: 120_000, bodyTimeout: 120_000 });
  });

  it('caps the socket timers at the maximum', async () => {
    slow(1);
    const { client, seen } = spyClient();
    await client.request(`${ORIGIN}/upload`, { method: 'POST', timeoutMs: 3_600_000 });
    expect(seen[0]).toMatchObject({
      headersTimeout: MAX_REQUEST_TIMEOUT_MS,
      bodyTimeout: MAX_REQUEST_TIMEOUT_MS,
    });
  });

  it('leaves the socket timers to the agent without an override', async () => {
    slow(1);
    const { client, seen } = spyClient();
    await client.request(`${ORIGIN}/upload`, { method: 'POST', timeoutMs: 5_000 });
    expect(seen[0]).not.toHaveProperty('headersTimeout');
    expect(seen[0]).not.toHaveProperty('bodyTimeout');
  });
});

describe('requestTimeout', () => {
  it.each([
    [30_000, undefined, 30_000],
    [30_000, 10_000, 30_000],
    [30_000, Number.NaN, 30_000],
    [30_000, 460_000, 460_000],
    [30_000, 3_600_000, MAX_REQUEST_TIMEOUT_MS],
    [30_000, Number.POSITIVE_INFINITY, MAX_REQUEST_TIMEOUT_MS],
    [900_000, 3_600_000, 900_000],
  ])('policy %d with %d gives %d', (policyMs, requestedMs, expected) => {
    expect(requestTimeout(policyMs, requestedMs)).toBe(expected);
  });
});
