import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider, type QueryKey } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from './client.ts';
import type { WriteKind } from './write-key.ts';

interface Write<V> {
  mutateAsync(value: V): Promise<unknown>;
}

type Reply = () => Response;

function wrapperFor(
  fetch: typeof globalThis.fetch,
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } }),
) {
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  return ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
}

export async function keysAcrossLostAnswer<V>(
  useWrite: () => Write<V>,
  value: V,
  reply: () => Response = () => Response.json({}, { status: 201 }),
  between: () => void = () => undefined,
): Promise<(string | null)[]> {
  const keys: (string | null)[] = [];
  let lose = true;
  const wrapper = wrapperFor(async (input) => {
    const request = input as Request;
    if (request.method === 'GET') return Response.json({ items: [] });
    keys.push(request.headers.get('idempotency-key'));
    if (!lose) return reply();
    lose = false;
    throw new TypeError('network down');
  });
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

export const lost: Reply = () => {
  throw new TypeError('network down');
};
const refused = (code: string, status: number): Reply => {
  return () => Response.json({ error: { code, message: '' } }, { status });
};

export type Attempt<V> = (value: V) => Promise<unknown>;

export interface WriteContract<V> {
  readonly kind: WriteKind;
  readonly input: V;
  readonly success?: Reply;
}

export type Step<V> = readonly [V, Reply] | 'later';

// Every request of one call gets that call's reply, so a write that retries inside the call
// can't hide a fresh key per call; each call counts with the key of its first request.
export async function keysOver<V>(
  useAttempt: () => Attempt<V>,
  steps: readonly Step<V>[],
): Promise<(string | null)[]> {
  const keys: (string | null)[] = [];
  let reply: Reply = lost;
  let first = true;
  const wrapper = wrapperFor(async (raw) => {
    const request = raw as Request;
    if (request.method === 'GET') return Response.json({ items: [] });
    if (first) keys.push(request.headers.get('idempotency-key'));
    first = false;
    return reply();
  });
  const { result } = renderHook(useAttempt, { wrapper });
  for (const step of steps) {
    if (step === 'later') {
      tenMinutesPass();
      continue;
    }
    const [input, next] = step;
    reply = next;
    first = true;
    await result.current(input).catch(() => undefined);
  }
  return keys;
}

function keysFor<V>(
  useAttempt: () => Attempt<V>,
  input: V,
  replies: readonly (Reply | 'later')[],
): Promise<(string | null)[]> {
  const steps = replies.map((reply): Step<V> => (reply === 'later' ? 'later' : [input, reply]));
  return keysOver(useAttempt, steps);
}

const WINDOWED: readonly WriteKind[] = ['repeatable-create', 'replace', 'copy', 'set'];

export function writeContract<V>(useAttempt: () => Attempt<V>, contract: WriteContract<V>): void {
  const { kind, input, success = ok } = contract;
  const keys = (replies: readonly (Reply | 'later')[]) => keysFor(useAttempt, input, replies);
  describe(`write contract (${kind})`, () => {
    afterEach(() => {
      cleanup();
      vi.useRealTimers();
    });
    const replays = kind !== 'set';
    it(`resends under ${replays ? 'the same' : 'a new'} key after a lost answer`, async () => {
      const [first, second] = await keys([lost, success]);
      expect(second === first).toBe(replays);
    });
    it('sends the next write under a new key after a success', async () => {
      const [first, second] = await keys([success, success]);
      expect(second).not.toBe(first);
    });
    it('sends under a new key after a clear refusal', async () => {
      const [first, second] = await keys([refused('unprocessable', 422), success]);
      expect(second).not.toBe(first);
    });
    it('drops a key the server holds for another request, even after a lost answer', async () => {
      const reused = refused('idempotency_key_reused', 409);
      const [first, , third] = await keys([lost, reused, success]);
      expect(third).not.toBe(first);
    });
    const windowed = WINDOWED.includes(kind);
    it(`${windowed ? 'starts over' : 'still replays'} ten minutes after a lost answer`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const [first, second] = await keys([lost, 'later', success]);
      expect(second === first).toBe(!windowed);
    });
  });
}

export function refreshContract<V>(useAttempt: () => Attempt<V>, input: V, list: QueryKey): void {
  it(`refreshes ${JSON.stringify(list)} after a lost answer`, async () => {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const wrapper = wrapperFor(async (raw) => {
      if ((raw as Request).method === 'GET') return Response.json({ items: [] });
      return lost();
    }, queryClient);
    const { result } = renderHook(useAttempt, { wrapper });
    await result.current(input).catch(() => undefined);
    expect(invalidate).toHaveBeenCalledWith(expect.objectContaining({ queryKey: list }));
    cleanup();
  });
}
