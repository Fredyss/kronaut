// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Hold, holdWhile, runOnceFree, untilStays, useHeld, useHold } from './use-stay.ts';

afterEach(cleanup);

const hold = (first: Hold | null) =>
  renderHook(({ now }: { now: Hold | null }) => useHold(now), { initialProps: { now: first } });

describe('what waits for a held page (AUTH-07)', () => {
  it('runs once, after the last hold has gone', async () => {
    const run = vi.fn();
    const change = hold('change');
    const codes = hold('codes');
    expect(runOnceFree(run)).toBe(true);
    expect(runOnceFree(run)).toBe(true);
    change.rerender({ now: null });
    codes.rerender({ now: 'shown' });
    await Promise.resolve();
    expect(run).not.toHaveBeenCalled();
    codes.rerender({ now: null });
    await Promise.resolve();
    hold('codes').unmount();
    await Promise.resolve();
    expect(run).toHaveBeenCalledOnce();
  });

  it("doesn't wait for a person who is signing out", () => {
    hold('leaving');
    expect(runOnceFree(vi.fn())).toBe(false);
  });
});

it('waits until the person no longer signs out, whatever else goes meanwhile', async () => {
  const leaving = hold('leaving');
  const other = hold('post');
  const stays = vi.fn();
  void untilStays().then(stays);
  other.unmount();
  await new Promise((resolve) => setTimeout(resolve));
  expect(stays).not.toHaveBeenCalled();
  leaving.unmount();
  await vi.waitFor(() => expect(stays).toHaveBeenCalled());
});

describe('a hold for work', () => {
  const heldNow = () => renderHook(useHeld).result.current;

  it('goes with the work, also when that fails', async () => {
    const work = Promise.withResolvers<void>();
    const done = holdWhile('post', () => work.promise);
    expect(heldNow()).toBe('post');
    work.reject(new Error('no answer'));
    await expect(done).rejects.toThrow('no answer');
    expect(heldNow()).toBeNull();
  });

  it('goes after a minute without an answer', () => {
    vi.useFakeTimers();
    void holdWhile('post', () => new Promise(() => undefined));
    vi.advanceTimersByTime(59_999);
    expect(heldNow()).toBe('post');
    vi.advanceTimersByTime(1);
    expect(heldNow()).toBeNull();
    vi.useRealTimers();
  });
});
