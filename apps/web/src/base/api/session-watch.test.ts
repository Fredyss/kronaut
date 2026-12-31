// @vitest-environment happy-dom
import { toApiRequestError } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { trackChange } from '../ui/track-change.ts';
import { ME_KEY } from './me.ts';
import { forgetChanges, sessionEnded } from './session-change.ts';
import { watchSession } from './session-watch.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  forgetChanges();
  vi.useRealTimers();
});

const ME = { user: { id: 'usr_1' } };
const watch = (queryClient: QueryClient, askAgain: () => void = () => undefined) =>
  watchSession(queryClient, { askAgain, loadAnew: () => undefined });

it('holds requests while the page waits for its codes, and lets them go if the person comes back', async () => {
  const queryClient = new QueryClient();
  const askAgain = vi.fn();
  const loadAnew = vi.fn();
  const { untilSure } = watchSession(queryClient, { askAgain, loadAnew });
  const answer = (id: string) =>
    queryClient.fetchQuery({ queryKey: ME_KEY, queryFn: () => ({ user: { id } }) });
  await answer('usr_1');
  expect(untilSure()).toBeUndefined();
  await answer('usr_2');
  expect(loadAnew).toHaveBeenCalledTimes(1);
  const goes = vi.fn();
  void untilSure()?.then(goes);
  await vi.advanceTimersByTimeAsync(1_000);
  expect(goes).not.toHaveBeenCalled();
  expect(askAgain).not.toHaveBeenCalled();
  await answer('usr_1');
  expect(goes).toHaveBeenCalledTimes(1);
  expect(untilSure()).toBeUndefined();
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
