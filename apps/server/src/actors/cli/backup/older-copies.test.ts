import { createHash } from 'node:crypto';
import { newMark } from '@kronaut/media/testing';
import { describe, expect, it } from 'vitest';
import { copyName, type MediaCopy } from './media-list.ts';
import { type MediaRow, rewrittenSince, withRows } from './older-copies.ts';

const KEY = `${'ab'.repeat(32)}.jpg`;
const RECIPIENT = 'age1test';
const PHOTO = createHash('sha256').update('a photo').digest();
const OTHER = createHash('sha256').update('other bytes').digest();

function copyOf(sha256: Buffer, mediaSeal?: string): MediaCopy {
  return {
    ...{ key: KEY, bytes: 7, mtimeMs: 0, name: copyName(RECIPIENT, KEY, sha256) },
    ...{ sealedBytes: 207, sealedSha256: 'ab'.repeat(32), mediaSeal },
  };
}

const known = (versions: number[]) => ({
  recipient: RECIPIENT,
  knowsKey: async (version: number) => versions.includes(version),
});

describe('an older copy of a file that was encrypted since', () => {
  const [first, second] = [newMark(1), newMark(2)];

  it.each([
    ['plain and right', { last: copyOf(PHOTO), mark: first, media: known([1]) }, 'encrypted'],
    ['plain with other bytes', { last: copyOf(OTHER), mark: first, media: known([1]) }, null],
    [
      'plain, of a file without a row',
      { last: copyOf(PHOTO), mark: first, media: known([1]), sha256: null },
      null,
    ],
    [
      'under an older key',
      { last: copyOf(OTHER, first), mark: second, media: known([1, 2]) },
      'moved',
    ],
    [
      'under an older key, of a file that was damaged',
      {
        last: { ...copyOf(OTHER, first), doubtful: true as const },
        mark: second,
        media: known([1, 2]),
      },
      null,
    ],
    [
      'under a key that was given up',
      { last: copyOf(OTHER, first), mark: second, media: known([2]) },
      null,
    ],
    [
      'under the same key, as after an upload',
      { last: copyOf(OTHER, first), mark: newMark(1), media: known([1]) },
      null,
    ],
    [
      'plain, of a file under no known key',
      { last: copyOf(PHOTO), mark: second, media: known([1]) },
      null,
    ],
    ['under a newer key', { last: copyOf(OTHER, second), mark: first, media: known([1, 2]) }, null],
    [
      'encrypted, while the file is plain',
      { last: copyOf(OTHER, first), mark: undefined, media: known([1]) },
      null,
    ],
  ])('that is %s', async (_name, { last, mark, media, ...row }, expected) => {
    const live = { sha256: PHOTO, ...row, mediaSeal: mark };
    expect(await rewrittenSince(last, live, media)).toBe(expected);
  });

  it('says nothing for a copy under another backup key', async () => {
    const last = { ...copyOf(PHOTO), name: copyName('age1other', KEY, PHOTO) };
    const live = { sha256: PHOTO, mediaSeal: newMark(1) };
    expect(await rewrittenSince(last, live, known([1]))).toBeNull();
  });
});

it('reads the rows of many files in parts', async () => {
  const photo: MediaRow = { sha256: PHOTO, isDamaged: true };
  const keys = Array.from({ length: 2001 }, (_, index) => `k${index}`);
  const read: number[] = [];
  const rowsOf = async (part: readonly string[]) => {
    read.push(part.length);
    return new Map(part.filter((key) => key !== 'k1000').map((key) => [key, photo]));
  };
  const found = new Map<string, MediaRow>();
  for await (const { key, row } of withRows(keys, { rowsOf })) found.set(key, row);
  expect([...found.keys()]).toEqual(keys);
  expect(found.get('k1000')).toEqual({ sha256: null, isDamaged: false });
  expect(found.get('k2000')).toEqual(photo);
  expect(read).toEqual([1000, 1000, 1]);
});
