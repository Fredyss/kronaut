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
const KINDS: readonly WriteKind[] = [
  'create',
  'repeatable-create',
  'replace',
  'copy',
  'delete',
  'set',
];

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

  it.each<[WriteKind, boolean]>([
    ['create', true],
    ['delete', true],
    ['replace', true],
    ['set', true],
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

describe('when the server finishes after the connection is gone', () => {
  afterEach(() => void vi.useRealTimers());

  async function readsAfter(reply: () => Response, kind: WriteKind = 'set') {
    vi.useFakeTimers();
    const { result, invalidate } = mount({ kind }, [reply]);
    await act(() => result.current.mutateAsync('txt_1').catch(() => undefined));
    const counts = [invalidate.mock.calls.length];
    for (const wait of [2999, 1, 11_999, 1, 60_000]) {
      await act(() => vi.advanceTimersByTimeAsync(wait));
      counts.push(invalidate.mock.calls.length);
    }
    return counts;
  }

  it('reads the list again 3 and 15 seconds after a lost answer', async () => {
    expect(await readsAfter(lost)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('reads it only once for a write that may stand beside a form', async () => {
    expect(await readsAfter(lost, 'replace')).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it.each([
    ['a success', ok],
    ['a refusal', answer('not_found', 404)],
  ])('reads it only once after %s', async (_name, reply) => {
    expect(await readsAfter(reply)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});
