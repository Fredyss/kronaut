import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { HEADER_BYTES, headerOf, SALT_BYTES } from './layout.ts';
import { isSealMark, markVersion, sealMark } from './seal-mark.ts';

describe('what tells one encrypting of a file from another', () => {
  it('is the header, whatever comes after it', () => {
    const { bytes } = headerOf(2, randomBytes(SALT_BYTES));
    const mark = sealMark(Buffer.concat([bytes, randomBytes(100)]));
    expect(mark).toBe(bytes.toString('hex'));
    expect(sealMark(Buffer.concat([bytes, randomBytes(100)]))).toBe(mark);
    expect(sealMark(headerOf(2, randomBytes(SALT_BYTES)).bytes)).not.toBe(mark);
  });

  it('is known by its form, and names the version of the key', () => {
    const mark = sealMark(headerOf(7, randomBytes(SALT_BYTES)).bytes) ?? '';
    expect(isSealMark(mark)).toBe(true);
    expect(markVersion(mark)).toBe(7);
    for (const other of ['', mark.slice(2), `${mark}00`, 'ab'.repeat(HEADER_BYTES)]) {
      expect(isSealMark(other)).toBe(false);
    }
  });

  it('is missing for a plain file, one of a later format and one that is cut short', () => {
    const { bytes } = headerOf(1, randomBytes(SALT_BYTES));
    const later = Buffer.from(bytes);
    later.writeUInt32BE(2, 8);
    expect(sealMark(Buffer.from('a photo'))).toBeUndefined();
    expect(sealMark(later)).toBeUndefined();
    expect(sealMark(bytes.subarray(0, HEADER_BYTES - 1))).toBeUndefined();
  });
});
