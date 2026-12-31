// @vitest-environment happy-dom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useOnePress } from './one-press.ts';

beforeEach(() => void vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function mount() {
  const acted: string[] = [];
  const { result, rerender } = renderHook(
    ({ does, pending }) => ({ ...useOnePress(does, pending), does }),
    { initialProps: { does: 'keep', pending: false } },
  );
  return {
    acted,
    rerender,
    busy: () => result.current.busy,
    press() {
      act(() => {
        result.current.press(() => acted.push(result.current.does));
      });
    },
  };
}

function pass(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it('acts at once, and again after a refusal, because the button still does the same', () => {
  const { acted, busy, press, rerender } = mount();
  press();
  rerender({ does: 'keep', pending: true });
  expect(busy()).toBe(true);
  rerender({ does: 'keep', pending: false });
  expect(busy()).toBe(false);
  press();
  expect(acted).toEqual(['keep', 'keep']);
});

it('takes a second press for the first one until a second after the button has turned', () => {
  const { acted, busy, press, rerender } = mount();
  press();
  rerender({ does: 'keep', pending: true });
  rerender({ does: 'unkeep', pending: false });
  pass(500);
  press();
  expect(acted).toEqual(['keep']);
  pass(999);
  expect(busy()).toBe(true);
  pass(1);
  expect(busy()).toBe(false);
  press();
  expect(acted).toEqual(['keep', 'unkeep']);
});

it('waits for the last of many quick presses, also while the answer is on the way', () => {
  const { acted, press, rerender } = mount();
  press();
  rerender({ does: 'keep', pending: true });
  for (let held = 0; held < 20; held += 1) {
    pass(100);
    press();
  }
  rerender({ does: 'unkeep', pending: true });
  pass(1000);
  press();
  rerender({ does: 'unkeep', pending: false });
  for (let held = 0; held < 20; held += 1) {
    pass(100);
    press();
  }
  expect(acted).toEqual(['keep']);
});
