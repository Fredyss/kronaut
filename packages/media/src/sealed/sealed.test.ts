import { randomBytes } from 'node:crypto';
import { type FileHandle, mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mediaKeys } from './keys.ts';
import { HEADER_BYTES, kindOf, MAGIC, PART_BYTES, SEALED_PART_BYTES, TAG_BYTES } from './layout.ts';
import { openSealed } from './open.ts';
import { seal } from './seal.ts';

const FIRST = randomBytes(32);
const SECOND = randomBytes(32);
const old = mediaKeys(new Map([[1, FIRST]]));
const both = mediaKeys(
  new Map([
    [1, FIRST],
    [2, SECOND],
  ]),
);
const NAME = 'object:film';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-sealed-'));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

async function* chunksOf(bytes: Buffer, size: number): AsyncGenerator<Buffer> {
  for (let at = 0; at < bytes.byteLength; at += size) yield bytes.subarray(at, at + size);
}

async function sealed(plain: Buffer, { keys = both, name = NAME, size = 10_000 } = {}) {
  return await buffer(seal(keys, name, chunksOf(plain, size)));
}

async function withFile<T>(bytes: Buffer, work: (handle: FileHandle) => Promise<T>): Promise<T> {
  const path = join(dir, randomBytes(8).toString('hex'));
  await writeFile(path, bytes);
  const handle = await open(path);
  try {
    return await work(handle);
  } finally {
    await handle.close().catch(() => {});
  }
}

const read = (
  bytes: Buffer,
  range?: { start: number; end: number },
  { keys = both, name = NAME } = {},
) =>
  withFile(bytes, async (handle) => {
    const file = await openSealed(handle, { keys, name });
    return { size: file.size, version: file.version, plain: await buffer(file.stream(range)) };
  });

const SIZES = [
  0,
  1,
  PART_BYTES - 1,
  PART_BYTES,
  PART_BYTES + 1,
  2 * PART_BYTES,
  9 * PART_BYTES + 5,
];

describe('a sealed file', () => {
  it.each(SIZES)('gives back all %i bytes and their number', async (size) => {
    const plain = randomBytes(size);
    const file = await sealed(plain);
    const parts = Math.max(1, Math.ceil(size / PART_BYTES));
    expect(file.byteLength).toBe(HEADER_BYTES + size + parts * TAG_BYTES);
    const { plain: opened, ...facts } = await read(file);
    expect(facts).toEqual({ size, version: 2 });
    expect(opened.equals(plain)).toBe(true);
  });

  it.each([1, 7, PART_BYTES, PART_BYTES + 1, 3 * PART_BYTES])(
    'is the same whether it comes in pieces of %i bytes',
    async (size) => {
      const plain = randomBytes(size < 10 ? 100 : 2 * PART_BYTES + 100);
      expect((await read(await sealed(plain, { size }))).plain.equals(plain)).toBe(true);
    },
  );

  it.each([
    [0, 0],
    [0, PART_BYTES - 1],
    [PART_BYTES - 1, PART_BYTES],
    [PART_BYTES, 2 * PART_BYTES - 1],
    [70_000, 400_000],
    [5 * PART_BYTES + 3, 10 ** 9],
    [10 ** 8, 10 ** 9],
  ])('gives the bytes from %i to %i', async (start, end) => {
    const plain = randomBytes(6 * PART_BYTES + 9);
    const { plain: part, size } = await read(await sealed(plain), { start, end });
    expect(size).toBe(plain.byteLength);
    expect(part.equals(plain.subarray(start, end + 1))).toBe(true);
  });

  it('has other bytes each time, and none of the plain ones', async () => {
    const plain = Buffer.alloc(200_000, 'plain ');
    const [one, other] = [await sealed(plain), await sealed(plain)];
    expect(one.equals(other)).toBe(false);
    expect(one.includes('plain ')).toBe(false);
  });

  it('keeps opening with the older key, and a new one takes the newest', async () => {
    const plain = randomBytes(100);
    const before = await sealed(plain, { keys: old });
    expect(await read(before)).toEqual({ plain, size: 100, version: 1 });
  });
});

describe('a sealed file that was changed', () => {
  const plain = randomBytes(3 * PART_BYTES + 100);
  const partAt = (number: number) => HEADER_BYTES + number * SEALED_PART_BYTES;
  const changed = 'a part of the media file was changed';

  function flipped(file: Buffer, at: number): Buffer {
    const other = Buffer.from(file);
    other.writeUInt8(other.readUInt8(at) ^ 1, at);
    return other;
  }

  it.each([
    ['its version', HEADER_BYTES - 33, 'media key 3 is not there'],
    ['its salt', HEADER_BYTES - 1, changed],
    ['the last part', partAt(3) + 5, changed],
    ['the seal of the last part', partAt(3) + 100 + TAG_BYTES - 1, changed],
  ])('doesn’t open with another byte in %s', async (_where, at, message) => {
    await expect(read(flipped(await sealed(plain), at))).rejects.toThrow(message);
  });

  it('ends where a part in the middle was changed', async () => {
    const file = flipped(await sealed(plain), partAt(2) + 9);
    await withFile(file, async (handle) => {
      const stream = (await openSealed(handle, { keys: both, name: NAME })).stream({
        start: 0,
        end: 2 * PART_BYTES - 1,
      });
      expect((await buffer(stream)).equals(plain.subarray(0, 2 * PART_BYTES))).toBe(true);
    });
    await expect(read(file)).rejects.toThrow(changed);
    await expect(read(file, { start: 2 * PART_BYTES, end: 2 * PART_BYTES })).rejects.toThrow(
      changed,
    );
  });

  it('never gives a part in the place of another', async () => {
    const file = await sealed(plain);
    const swapped = Buffer.from(file);
    file.copy(swapped, partAt(0), partAt(1), partAt(2));
    file.copy(swapped, partAt(1), partAt(0), partAt(1));
    await expect(read(swapped)).rejects.toThrow(changed);
  });

  it.each([
    ['at a part', partAt(3)],
    ['in a part', partAt(2) + 700],
    ['in the seal of a part', partAt(3) + 9],
    ['after the header', HEADER_BYTES],
    ['in the header', HEADER_BYTES - 5],
  ])('doesn’t open when it was cut short %s', async (_where, length) => {
    await expect(read((await sealed(plain)).subarray(0, length))).rejects.toThrow(
      /was changed$|cut short$/,
    );
  });

  it.each([1, TAG_BYTES, SEALED_PART_BYTES])('doesn’t open with %i more bytes', async (more) => {
    const longer = Buffer.concat([await sealed(plain), randomBytes(more)]);
    await expect(read(longer)).rejects.toThrow(changed);
  });

  it('doesn’t open under another name or another key', async () => {
    const file = await sealed(plain);
    await expect(read(file, undefined, { name: 'object:other' })).rejects.toThrow(changed);
    const foreign = mediaKeys(new Map([[2, randomBytes(32)]]));
    await expect(read(file, undefined, { keys: foreign })).rejects.toThrow(changed);
    await expect(read(file, undefined, { keys: old })).rejects.toThrow('media key 2 is not there');
  });
});

describe('the handle of a file', () => {
  const closed = (handle: FileHandle) => expect.poll(() => handle.fd).toBe(-1);

  it('is closed when the stream ends, also when nobody read it', async () => {
    const path = join(dir, 'handles');
    await writeFile(path, await sealed(randomBytes(500_000)));
    const opened = async () => {
      const handle = await open(path);
      return { handle, file: await openSealed(handle, { keys: both, name: NAME }) };
    };
    const whole = await opened();
    await buffer(whole.file.stream());
    await closed(whole.handle);
    const unread = await opened();
    unread.file.stream().destroy();
    await closed(unread.handle);
  });

  it('stays the caller’s when the file doesn’t open', async () => {
    await withFile(randomBytes(HEADER_BYTES + 100), async (handle) => {
      await expect(openSealed(handle, { keys: both, name: NAME })).rejects.toThrow();
      expect(handle.fd).toBeGreaterThan(0);
    });
  });
});

describe('what the first bytes say', () => {
  it('tells a plain file, a sealed one and one of a later format apart', async () => {
    const file = await sealed(Buffer.from('film'));
    expect(kindOf(file)).toBe('sealed');
    expect(kindOf(Buffer.from('not sealed'))).toBe('plain');
    expect(kindOf(Buffer.alloc(0))).toBe('plain');
    expect(kindOf(MAGIC)).toBe('unknown');
    const later = Buffer.from(file);
    later.writeUInt32BE(2, MAGIC.byteLength);
    expect(kindOf(later)).toBe('unknown');
  });
});

describe('the media keys', () => {
  it.each([
    ['none at all', new Map()],
    ['one that is too short', new Map([[1, randomBytes(31)]])],
    ['a version below 1', new Map([[0, randomBytes(32)]])],
  ])('are refused with %s', (_what, versions) => {
    expect(() => mediaKeys(versions)).toThrow(TypeError);
  });
});

describe('a damaged part', () => {
  it('ends the stream after the good parts before it', async () => {
    const plain = randomBytes(4 * PART_BYTES);
    const file = await sealed(plain);
    const at = HEADER_BYTES + 2 * SEALED_PART_BYTES;
    file.writeUInt8(file.readUInt8(at) ^ 1, at);
    const pieces: Buffer[] = [];
    await withFile(file, async (handle) => {
      const { stream } = await openSealed(handle, { keys: both, name: NAME });
      const reading = (async () => {
        for await (const piece of stream()) pieces.push(piece as Buffer);
      })();
      await expect(reading).rejects.toThrow('a part of the media file was changed');
    });
    expect(Buffer.concat(pieces)).toEqual(plain.subarray(0, 2 * PART_BYTES));
  });
});
