import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { ApiClientContext } from './client.ts';

interface Write<V> {
  mutateAsync(value: V): Promise<unknown>;
}

export async function keysAcrossLostAnswer<V>(
  useWrite: () => Write<V>,
  value: V,
  reply: () => Response = () => Response.json({}, { status: 201 }),
  between: () => void = () => undefined,
): Promise<(string | null)[]> {
  const keys: (string | null)[] = [];
  let lose = true;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (request.method === 'GET') return Response.json({ items: [] });
      keys.push(request.headers.get('idempotency-key'));
      if (!lose) return reply();
      lose = false;
      throw new TypeError('network down');
    },
  });
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(useWrite, { wrapper });
  await result.current.mutateAsync(value).catch(() => undefined);
  between();
  await result.current.mutateAsync(value);
  return keys;
}

export const ok = () => Response.json({}, { status: 201 });

export function tenMinutesPass(): void {
  vi.setSystemTime(Date.now() + 11 * 60 * 1000);
}
