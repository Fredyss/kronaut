import { describe, expect, it } from 'vitest';
import { CHUNK_BYTES, planChunks } from './chunks.ts';

const C = CHUNK_BYTES;

function shape(size: number) {
  const plan = planChunks(size);
  return {
    chunkSize: plan.chunkSize,
    count: plan.ranges.length,
    last: plan.ranges.at(-1),
  };
}

describe('tiktok chunk planning', () => {
  it.each([
    [1, { chunkSize: 1, count: 1, last: { start: 0, end: 1 } }],
    [4_194_304, { chunkSize: 4_194_304, count: 1, last: { start: 0, end: 4_194_304 } }],
    [C, { chunkSize: C, count: 1, last: { start: 0, end: C } }],
    [C + 1, { chunkSize: C, count: 1, last: { start: 0, end: C + 1 } }],
    [2 * C - 1, { chunkSize: C, count: 1, last: { start: 0, end: 2 * C - 1 } }],
    [2 * C, { chunkSize: C, count: 2, last: { start: C, end: 2 * C } }],
    [50_000_123, { chunkSize: C, count: 5, last: { start: 4 * C, end: 50_000_123 } }],
  ])('plans %i bytes', (size, expected) => {
    expect(shape(size)).toEqual(expected);
  });

  it('covers every byte once, in order, with total_chunk_count = floor(size / chunk)', () => {
    const size = 7 * C + 123;
    const plan = planChunks(size);
    expect(plan.ranges).toHaveLength(Math.floor(size / plan.chunkSize));
    let next = 0;
    for (const range of plan.ranges) {
      expect(range.start).toBe(next);
      next = range.end;
    }
    expect(next).toBe(size);
  });

  it('keeps every chunk within 5–64 MB and the last within 128 MB', () => {
    const plan = planChunks(4_000_000_000);
    const sizes = plan.ranges.map((range) => range.end - range.start);
    expect(sizes.slice(0, -1).every((bytes) => bytes === C)).toBe(true);
    expect(C).toBeGreaterThanOrEqual(5 * 1024 * 1024);
    expect(C).toBeLessThanOrEqual(64_000_000);
    expect(sizes.at(-1)).toBeLessThanOrEqual(128_000_000);
    expect(plan.ranges.length).toBeLessThanOrEqual(1_000);
  });

  it.each([0, -1, 1.5])('refuses a %d-byte video', (size) => {
    expect(() => planChunks(size)).toThrow('permanent:video_required');
  });

  it('refuses a file that needs more than 1,000 chunks', () => {
    expect(() => planChunks(1_001 * C)).toThrow('permanent:video_too_large');
  });
});
