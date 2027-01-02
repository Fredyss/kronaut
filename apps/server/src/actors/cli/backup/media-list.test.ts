import { newMark } from '@kronaut/media/testing';
import { describe, expect, it } from 'vitest';
import { copyName, formatMediaList, type MediaCopy, parseMediaList } from './media-list.ts';

const RECIPIENT = `age1${'q'.repeat(58)}`;

function copy(digit: string): MediaCopy {
  return {
    key: `${digit.repeat(64)}.jpg`,
    bytes: 10,
    mtimeMs: 1_767_000_000_000.25,
    name: digit.repeat(64),
    sealedBytes: 210,
    sealedSha256: 'f'.repeat(64),
  };
}

async function* each<T>(values: readonly T[]): AsyncGenerator<T> {
  yield* values;
}

async function format(copies: readonly MediaCopy[]): Promise<string> {
  let text = '';
  for await (const line of formatMediaList(RECIPIENT, each(copies))) text += line;
  return text;
}

const parse = (text: string) => parseMediaList(each([Buffer.from(text)]));

describe('media list', () => {
  it('reads back what it wrote, also cut into single bytes and without any file', async () => {
    const copies: MediaCopy[] = [
      copy('a'),
      { ...copy('b'), mediaSeal: newMark(1), doubtful: true },
      { ...copy('c'), recheck: true },
    ];
    const text = await format(copies);
    const bytes = [...Buffer.from(text)].map((byte) => Uint8Array.of(byte));
    const list = await parseMediaList(each(bytes));
    expect(list.recipient).toBe(RECIPIENT);
    expect([...list.copies.values()]).toEqual(copies);
    expect((await parse(await format([]))).copies.size).toBe(0);
  });

  it('refuses a list that was cut short, changed or added to', async () => {
    const text = await format([copy('a'), copy('b')]);
    const lines = text.trimEnd().split('\n');
    const damaged = [
      '',
      text.slice(0, -1),
      `${lines.slice(0, -1).join('\n')}\n`,
      `${[lines[0], lines[1], lines[3]].join('\n')}\n`,
      `${[lines[0], lines[1], lines[1], lines[3]].join('\n')}\n`,
      `${text}${lines[1]}\n`,
      text.replace(`"name":"${'a'.repeat(64)}"`, `"name":"c${'a'.repeat(63)}"`),
      text.replace(`"name":"${'a'.repeat(64)}"`, '"name":"../../etc/passwd"'),
      text.replace(`${'a'.repeat(64)}.jpg`, '../secret'),
      'x'.repeat(10_000),
    ];
    for (const text of damaged) await expect(parse(text)).rejects.toThrow('is damaged');
  });

  it('needs less room for a line than the look at the free space counts', async () => {
    const longest: MediaCopy = {
      ...copy('a'),
      bytes: 9e11,
      sealedBytes: 9e11,
      mediaSeal: newMark(1),
      recheck: true,
      doubtful: true,
    };
    const [, line = ''] = (await format([longest])).split('\n');
    expect(line.length).toBeGreaterThan(400);
    expect(line.length).toBeLessThan(500);
  });

  it('refuses a list that is not sorted, so it finds a repeated key without keeping them all', async () => {
    await expect(parse(await format([copy('b'), copy('a')]))).rejects.toThrow('is damaged');
    await expect(parse(await format([copy('a'), copy('a')]))).rejects.toThrow('is damaged');
  });

  it('keeps only the copies it is asked for, and still checks the others', async () => {
    const text = await format([copy('a'), copy('b')]);
    const seen: string[] = [];
    const list = await parseMediaList(each([text]), ({ key }, recipient) => {
      seen.push(recipient);
      return key.startsWith('b');
    });
    expect(list.copies).toEqual(new Map([[copy('b').key, copy('b')]]));
    expect(seen).toEqual([RECIPIENT, RECIPIENT]);
  });

  it('names a copy after the backup key, the storage key and the content', () => {
    const hash = Buffer.alloc(32, 1);
    const names = [
      copyName(RECIPIENT, 'a', hash),
      copyName('age1other', 'a', hash),
      copyName(RECIPIENT, 'b', hash),
      copyName(RECIPIENT, 'a', Buffer.alloc(32, 2)),
    ];
    expect(new Set(names).size).toBe(4);
    expect(copyName(RECIPIENT, 'a', hash)).toBe(names[0]);
  });
});
