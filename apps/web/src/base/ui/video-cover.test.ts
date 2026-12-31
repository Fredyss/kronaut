import { describe, expect, it } from 'vitest';
import { videoCoverUse } from './video-cover.tsx';

const WIDE = { width: 16, height: 9 };
const TALL = { width: 9, height: 16 };
const RULES = {
  video: { cover: { shows: [WIDE], tall: { maxDurationMs: 180_000, shows: [TALL] } } },
};
const video = (width: number | null, height: number | null, durationMs: number | null) => ({
  width,
  height,
  durationMs,
});

describe('videoCoverUse', () => {
  it.each([
    ['a wide video', video(1920, 1080, 60_000), WIDE],
    ['a vertical one', video(1080, 1920, 180_000), TALL],
    ['a square one', video(1080, 1080, 60_000), TALL],
    ['a long vertical one', video(1080, 1920, 180_001), WIDE],
    ['one of unknown length', video(1080, 1920, null), WIDE],
    ['one of unknown size', video(null, null, 60_000), WIDE],
    ['one that is not loaded', undefined, WIDE],
  ])('knows the part that stays for %s', (_, shape, part) => {
    expect(videoCoverUse(RULES, false, shape)).toEqual({ setBy: 'kronaut', shows: [part] });
  });
});
