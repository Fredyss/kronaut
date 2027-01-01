// @vitest-environment happy-dom
import { toApiRequestError } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackChange } from '../ui/track-change.ts';
import { ME_KEY } from './me.ts';
import { forgetChanges, sessionEnded } from './session-change.ts';
import { SIGNED_IN_KEY, startSession, watchSession } from './session-watch.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.unstubAllGlobals();
  forgetChanges();
  localStorage.clear();
  vi.useRealTimers();
});

const ME = { user: { id: 'usr_1' } };
const watch = (queryClient: QueryClient, askAgain: () => void = () => undefined) =>
  watchSession(queryClient, { askAgain, loadAnew: () => undefined });

describe('requests of a page that is of somebody else, or may be', () => {
  function open() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const askAgain = vi.fn();
    const loadAnew = vi.fn();
    const { asks, untilSure } = watchSession(queryClient, { askAgain, loadAnew });
    const answer = (id: string) =>
      queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => ({ user: { id } }) });
    const goes = async () => {
      const result = Promise.resolve(untilSure()).then(
        () => 'sent',
        ({ status }: { status: number }) => status,
      );
      await vi.advanceTimersByTimeAsync(0);
      return { result };
    };
    return { queryClient, askAgain, loadAnew, asks, untilSure, answer, goes };
  }

  it('are refused while the page waits for its codes, and go if the person comes back', async () => {
    const { askAgain, loadAnew, untilSure, answer, goes } = open();
    await answer('usr_1');
    expect(untilSure()).toBeUndefined();
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    const waiting = await goes();
    expect(askAgain).toHaveBeenCalledTimes(1);
    await answer('usr_2');
    expect(await waiting.result).toBe(401);
    expect(loadAnew).toHaveBeenCalledTimes(1);
    expect(await (await goes()).result).toBe(401);
    expect(askAgain).toHaveBeenCalledTimes(1);
    localStorage.clear();
    await answer('usr_1');
    expect(untilSure()).toBeUndefined();
  });

  it('are given up after ten seconds, and never go out later', async () => {
    const { answer, goes } = open();
    await answer('usr_1');
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    const { result } = await goes();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await result).toBe(0);
  });

  it('ask anew when the question has no answer for half a minute', async () => {
    const { askAgain, asks, answer, goes } = open();
    askAgain.mockImplementation(asks);
    await answer('usr_1');
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    await goes();
    await vi.advanceTimersByTimeAsync(29_999);
    await goes();
    expect(askAgain).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    const { result } = await goes();
    expect(askAgain).toHaveBeenCalledTimes(2);
    await answer('usr_1');
    expect(await result).toBe('sent');
  });

  it('are refused when the session ends during the question, and ask again after it', async () => {
    const { queryClient, askAgain, asks, answer, goes } = open();
    await answer('usr_1');
    localStorage.setItem(SIGNED_IN_KEY, 'a later one');
    const { result } = await goes();
    asks();
    queryClient.clear();
    expect(await result).toBe(401);
    await goes();
    expect(askAgain).toHaveBeenCalledTimes(2);
  });

  it('wait after a new sign-in on it, also without a mark', async () => {
    vi.stubGlobal('localStorage', undefined);
    const { queryClient, answer, untilSure } = open();
    await answer('usr_1');
    expect(untilSure()).toBeUndefined();
    startSession(queryClient);
    expect(untilSure()).toBeInstanceOf(Promise);
  });
});

const lose = () =>
  trackChange('password', () => Promise.reject(toApiRequestError(null, 502))).catch(() => null);

it.each([
  ['asks again a minute after a lost change', () => undefined, 1],
  ['asks nothing after the person has signed out', forgetChanges, 0],
])('%s (AUTH-07)', async (_what, meanwhile, times) => {
  const queryClient = new QueryClient();
  const askAgain = vi.fn();
  watch(queryClient, askAgain);
  await lose();
  await queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => ME });
  meanwhile();
  await vi.advanceTimersByTimeAsync(59_000);
  expect(askAgain).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1_000);
  expect(askAgain).toHaveBeenCalledTimes(times);
});

it('takes a new name in the cache for no answer of the session (AUTH-07)', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  watch(queryClient);
  await lose();
  await vi.advanceTimersByTimeAsync(60_000);
  const refused = Promise.withResolvers<never>();
  const asked = queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => refused.promise });
  queryClient.setQueryData(ME_KEY, 'a new name');
  expect(sessionEnded()).toEqual(['password']);
  refused.reject(toApiRequestError(null, 401));
  await expect(asked).rejects.toMatchObject({ status: 401 });
});

it('goes by the time of the question, not of a slow answer (AUTH-07)', async () => {
  const queryClient = new QueryClient();
  watch(queryClient);
  await lose();
  const slow = Promise.withResolvers<typeof ME>();
  const asked = queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => slow.promise });
  await vi.advanceTimersByTimeAsync(60_000);
  slow.resolve(ME);
  await asked;
  expect(sessionEnded()).toEqual(['password']);
});
