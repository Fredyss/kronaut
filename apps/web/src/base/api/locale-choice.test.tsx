// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountLocale, useLocaleChoice } from './locale-choice.ts';
import { LIMIT_MS } from './lost-answer.ts';
import { type Me, meQuery } from './me.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.clearAllMocks();
});

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

// A server that saves a language when the test answers its request, and says 500 to the ones that fail.
function start(locale = 'en') {
  const server = { locale };
  const meNow = (id = 'usr_1') =>
    ({ user: { id, displayName: null, email: 'a@b.test', locale: server.locale } }) as Me;
  const asked: { readonly locale: string; answer(response?: Response): void }[] = [];
  const reads: (() => void)[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const { promise, resolve } = Promise.withResolvers<Response>();
      if (request.method === 'GET') {
        const read = Response.json(meNow());
        reads.push(() => resolve(read));
        return promise;
      }
      const { locale: next } = (await request.json()) as { locale: string };
      const answer = (response?: Response) => {
        if (response === undefined) server.locale = next;
        resolve(response ?? Response.json(meNow()));
      };
      asked.push({ locale: next, answer });
      return promise;
    },
  });
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
  const { queryKey } = meQuery(client);
  queryClient.setQueryData(queryKey, meNow());
  const wrapper = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useLocaleChoice(client), { wrapper });
  const pick = async (next: 'en' | 'sk' | 'cs') => {
    act(() => result.current.choose(next));
    await settle();
  };
  const answer = async (index: number, response?: Response) => {
    await waitFor(() => expect(asked.length).toBeGreaterThan(index));
    asked[index]?.answer(response);
    await settle();
  };
  const wanted = () => result.current.wanted;
  const saved = () => queryClient.getQueryData<Me>(queryKey)?.user.locale;
  return { client, queryClient, server, asked, reads, meNow, pick, answer, wanted, saved };
}

it('stays quiet on a 401, which signs the user out, and still switches back', async () => {
  const { pick, answer, wanted } = start();
  await pick('cs');
  expect(wanted()).toBe('cs');
  await answer(0, refused(401, 'unauthenticated'));
  await waitFor(() => expect(wanted()).toBe('en'));
  expect(toast).not.toHaveBeenCalled();
});

describe('a pick that is being saved', () => {
  it('stays when an older answer about the account comes', async () => {
    const { client, queryClient, reads, pick, answer, wanted, saved } = start();
    await pick('cs');
    void queryClient.fetchQuery({ ...meQuery(client), staleTime: 0 });
    await settle();
    reads[0]?.();
    await settle();
    expect([wanted(), saved()]).toEqual(['cs', 'en']);
    await answer(0);
    await waitFor(() => expect([wanted(), saved()]).toEqual(['cs', 'cs']));
  });

  it('stays when an older question about the account is answered after it', async () => {
    const { client, queryClient, reads, pick, answer, wanted } = start();
    await pick('cs');
    const waiting = queryClient.fetchQuery({ ...meQuery(client), staleTime: 0 });
    await settle();
    await answer(0);
    reads[0]?.();
    await settle();
    expect(wanted()).toBe('cs');
    reads[1]?.();
    expect((await waiting).user.locale).toBe('cs');
  });

  it('is what the next page loads', async () => {
    const { queryClient, meNow, pick, answer } = start();
    await pick('cs');
    await pick('sk');
    expect(accountLocale(queryClient, meNow())).toBe('sk');
    await answer(0, refused(500, 'internal'));
    await answer(1, refused(500, 'internal'));
    await waitFor(() => expect(accountLocale(queryClient, meNow())).toBe('en'));
  });

  it('is asked for again when its answer is lost, because it can be saved already', async () => {
    const { server, client, queryClient, reads, pick, answer, wanted } = start();
    renderHook(() => useQuery({ ...meQuery(client), staleTime: Infinity }), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    });
    await pick('cs');
    server.locale = 'cs';
    await answer(0, refused(502, 'internal'));
    await waitFor(() => expect(reads).toHaveLength(1));
    reads[0]?.();
    await waitFor(() => expect(wanted()).toBe('cs'));
  });

  it('says nothing about the next person', async () => {
    const { client, queryClient, reads, meNow, pick, answer, wanted, saved } = start();
    await pick('cs');
    queryClient.clear();
    queryClient.setQueryData(meQuery(client).queryKey, meNow('usr_2'));
    await settle();
    expect(wanted()).toBe('en');
    await answer(0);
    expect(saved()).toBe('en');
    expect(reads).toHaveLength(1);
  });

  it('asks nothing once nobody is signed in', async () => {
    const { queryClient, reads, pick, answer } = start();
    await pick('cs');
    queryClient.clear();
    await pick('sk');
    await answer(0);
    expect(reads).toHaveLength(0);
  });

  it('leaves the first question of the next sign-in alone', async () => {
    const { client, queryClient, reads, pick, answer } = start();
    await pick('cs');
    queryClient.clear();
    const signingIn = queryClient.ensureQueryData(meQuery(client));
    await settle();
    await answer(0);
    reads[0]?.();
    expect((await signingIn).user.id).toBe('usr_1');
  });
});

describe('several picks in a row', () => {
  const fails = () => refused(500, 'internal');

  it('go on after a minute when one gets no answer', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { asked, pick, answer, saved } = start();
    await pick('cs');
    await pick('sk');
    await act(() => vi.advanceTimersByTimeAsync(LIMIT_MS));
    expect(asked.map(({ locale }) => locale)).toEqual(['cs', 'sk']);
    await answer(1);
    await waitFor(() => expect(saved()).toBe('sk'));
  });

  it.each([
    ['all are saved', [undefined, undefined], 'sk'],
    ['the first fails', [fails, undefined], 'sk'],
    ['the last fails', [undefined, fails], 'cs'],
    ['all fail', [fails, fails], 'en'],
  ])('are saved one after another: %s', async (_name, answers, last) => {
    const { server, asked, pick, answer, wanted, saved } = start();
    await pick('cs');
    await pick('sk');
    expect(asked.map(({ locale }) => locale)).toEqual(['cs']);
    expect(wanted()).toBe('sk');
    await answer(0, answers[0]?.());
    expect(wanted()).toBe('sk');
    await answer(1, answers[1]?.());
    const failures = answers.filter((given) => given !== undefined).length;
    await waitFor(() => {
      expect([wanted(), saved(), server.locale]).toEqual([last, last, last]);
      expect(toast).toHaveBeenCalledTimes(failures);
    });
  });
});
