// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ComposeStart } from '../use-compose-form.ts';
import { useOpenedWhen } from './opened-when.ts';
import type { WhenStart } from './when.ts';

const SLOT = { at: '2999-03-01T09:30', tz: 'Europe/Vienna' };

function opened(when: WhenStart, slot: Pick<ComposeStart, 'at' | 'tz'>) {
  const start = { ...slot, opened: { form: { when } } } as unknown as ComposeStart;
  const { when: state, whenChanged } = renderHook(() => useOpenedWhen(start, false)).result.current;
  return { mode: state.mode, date: state.date, time: state.time, tz: state.tz, whenChanged };
}

describe('the time an opened post starts with', () => {
  it('is the day a copy was made for', () => {
    expect(opened({ mode: 'draft' }, SLOT)).toEqual({
      mode: 'instant',
      date: '2999-03-01',
      time: '09:30',
      tz: 'Europe/Vienna',
      whenChanged: false,
    });
  });

  it('stays a draft when that time has passed or none was given', () => {
    expect(opened({ mode: 'draft' }, { ...SLOT, at: '2020-03-01T09:30' }).mode).toBe('draft');
    expect(opened({ mode: 'draft' }, {}).mode).toBe('draft');
  });

  it("is the post's own when it has one", () => {
    const own = { mode: 'instant', at: '2999-05-05T10:00', tz: 'Europe/Prague' } as const;
    expect(opened(own, SLOT)).toMatchObject({ date: '2999-05-05', tz: 'Europe/Prague' });
  });
});
