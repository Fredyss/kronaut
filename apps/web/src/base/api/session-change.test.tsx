// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LostAnswer, sessionWorks, unsettledChange, useTracked } from './session-change.ts';

afterEach(cleanup);

function setUp() {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { readonly children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const track = (change: 'factor' | 'password') =>
    renderHook(() => useTracked(change), { wrapper }).result.current;
  return { queryClient, factor: track('factor'), password: track('password') };
}

async function refused(): Promise<never> {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async () => Response.json({ error: { code: 'x', message: '' } }, { status: 422 }),
  });
  await client.get({ url: '/', throwOnError: true });
  throw new Error('was not refused');
}

describe('changes whose answer is open or lost (AUTH-07)', () => {
  it('forgets each of two at once with its own answer', async () => {
    const { queryClient, factor, password } = setUp();
    const open = Promise.withResolvers<null>();
    const first = password(() => open.promise);
    await expect(factor(refused)).rejects.not.toBeInstanceOf(LostAnswer);
    expect(unsettledChange(queryClient)).toBe('password');
    open.resolve(null);
    await first;
    expect(unsettledChange(queryClient)).toBeNull();
  });

  it('remembers a lost one until the session answers, and an open one also then', async () => {
    const { queryClient, factor, password } = setUp();
    const open = Promise.withResolvers<null>();
    const first = password(() => open.promise);
    const lost = factor(() => Promise.reject(new TypeError('no network')));
    await expect(lost).rejects.toBeInstanceOf(LostAnswer);
    expect(unsettledChange(queryClient)).toBe('factor');
    sessionWorks(queryClient);
    expect(unsettledChange(queryClient)).toBe('password');
    open.resolve(null);
    await first;
    expect(unsettledChange(queryClient)).toBeNull();
  });
});
