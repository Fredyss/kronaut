// @vitest-environment happy-dom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Hold, runOnceFree, useHold } from './use-stay.ts';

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
