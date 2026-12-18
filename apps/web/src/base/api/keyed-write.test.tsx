// @vitest-environment happy-dom
import { createApiClient, savedTextsDelete } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { m } from '../locale/i18n.ts';
import { ApiClientContext } from './client.ts';
import { useKeyedWrite } from './keyed-write.ts';
import { keysOver, lost, ok, writeContract } from './testing.tsx';
import type { WriteKind } from './write-key.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const LIST = ['saved-texts', 'ws_1'];
const KINDS: readonly WriteKind[] = ['create', 'repeatable-create', 'replace', 'copy', 'delete'];

interface Probe {
  readonly kind?: WriteKind;
  readonly report?: 'toast' | 'inline';
  readonly perTarget?: boolean;
}

function useProbe({ kind = 'create', report = 'inline', perTarget = false }: Probe = {}) {
  return useKeyedWrite(
    {
      kind,
      request: (savedTextId: string) => ({ path: { workspaceId: 'ws_1', savedTextId } }),
      route: (client, keyed) => savedTextsDelete({ client, ...keyed }),
      ...(perTarget ? { target: (savedTextId: string) => savedTextId } : {}),
    },
    { refresh: () => [LIST], report },
  );
}

const answer = (code: string, status: number) => () =>
  Response.json({ error: { code, message: '' } }, { status });

function mount(probe: Probe, replies: (() => Response)[]) {
  const keys: (string | null)[] = [];
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const fetch = async (raw: RequestInfo | URL) => {
    keys.push((raw as Request).headers.get('idempotency-key'));
    const reply = replies.shift();
    if (reply === undefined) throw new Error('no reply left');
    return reply();
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ApiClientContext.Provider>
  );
  const { result } = renderHook(() => useProbe(probe), { wrapper });
  return { result, keys, invalidate };
}

for (const kind of KINDS) {
  writeContract(() => useProbe({ kind }).mutateAsync, { kind, input: 'txt_1' });
}

describe('keys', () => {
  it('keeps one key per target', async () => {
    const steps = [['a', lost] as const, ['b', ok] as const, ['a', ok] as const];
    const [a, b, again] = await keysOver(() => useProbe({ perTarget: true }).mutateAsync, steps);
    expect(again).toBe(a);
    expect(b).not.toBe(a);
  });

  it('retries the exact failed input under the same key', async () => {
    const { result, keys } = mount({}, [lost, ok]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    await waitFor(() => expect(result.current.isError).toBe(true));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });
});

describe('failures', () => {
  it('toasts a refusal in toast mode', async () => {
    const { result } = mount({ report: 'toast' }, [answer('not_found', 404)]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    expect(toast).toHaveBeenCalledWith(expect.any(String), 'destructive');
    await waitFor(() =>
      expect(result.current.failure).toMatchObject({ class: 'changed', code: 'not_found' }),
    );
  });

  it('shows nothing for a 401, which signs the user out', async () => {
    const { result } = mount({ report: 'toast' }, [answer('unauthenticated', 401)]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    expect(toast).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.failure).toEqual({ class: 'reauth' }));
  });

  it('leaves an inline refusal to the form, without a toast', async () => {
    const { result } = mount({}, [answer('unprocessable', 422)]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    expect(toast).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.failure?.class).toBe('generic'));
  });

  it('words a lost answer as not confirmed, never as failed', async () => {
    const { result } = mount({}, [lost]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    await waitFor(() =>
      expect(result.current.failure).toEqual({ class: 'ambiguous', text: m.error_unconfirmed() }),
    );
  });

  it.each([
    ['toast', 'a still-running first attempt', answer('conflict', 409)],
    ['inline', 'a still-running first attempt', answer('conflict', 409)],
    ['inline', 'a rate limit', answer('rate_limited', 429)],
  ] as const)('keeps a %s retry refused by %s not confirmed', async (report, _name, reply) => {
    const { result, keys } = mount({ report }, [lost, reply]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    await waitFor(() => expect(result.current.isError).toBe(true));
    vi.mocked(toast).mockClear();
    act(() => result.current.retry());
    await waitFor(() => expect(keys).toHaveLength(2));
    await waitFor(() =>
      expect(result.current.failure).toEqual({ class: 'ambiguous', text: m.error_unconfirmed() }),
    );
    if (report === 'toast') {
      expect(toast).toHaveBeenCalledWith(m.error_unconfirmed(), 'destructive');
    }
  });

  it.each<[WriteKind, boolean]>([
    ['create', true],
    ['delete', true],
    ['replace', true],
    ['copy', false],
    ['repeatable-create', false],
  ])('promises a %s retry is safe: %s', (kind, safe) => {
    const { result } = mount({ kind }, []);
    expect(result.current.retrySafe).toBe(safe);
  });

  it.each([
    ['a success', ok],
    ['a refusal', answer('not_found', 404)],
    ['a lost answer', lost],
  ])('refreshes the list after %s', async (_name, reply) => {
    const { result, invalidate } = mount({}, [reply]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: LIST });
  });
});
