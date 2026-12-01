import { describe, expect, it } from 'vitest';
import { REQUEST_MAX_BYTES } from './manifest.ts';
import { uploadTimeoutMs } from './upload-timeout.ts';

describe('uploadTimeoutMs', () => {
  it.each([
    [0, 60_000],
    [1, 60_001],
    [125_000, 61_000],
    [10_000_000, 140_000],
    [REQUEST_MAX_BYTES, 460_000],
  ])('gives %d bytes %d ms', (bytes, expected) => {
    expect(uploadTimeoutMs(bytes)).toBe(expected);
  });

  it('stays below the egress cap for the largest send', () => {
    expect(uploadTimeoutMs(REQUEST_MAX_BYTES + 64 * 1024)).toBeLessThan(600_000);
  });
});
