import { expect, it } from 'vitest';
import { COMBINING_RUNS, shortenRuns } from './combining.ts';

function isOneRun(text: string): boolean {
  return text.match(COMBINING_RUNS)?.[0] === text;
}

it('covers every character that this Unicode version joins to the one before it', () => {
  const missed: string[] = [];
  for (let code = 0; code <= 0x10ffff; code++) {
    if (code >= 0xd800 && code <= 0xdfff) continue;
    const char = String.fromCodePoint(code);
    const decomposed = char.normalize('NFD');
    if (decomposed === char) continue;
    const [first = '', ...rest] = decomposed;
    if (!isOneRun(rest.join('')) && rest.length > 0) missed.push(code.toString(16));
    if (isOneRun(first) && !isOneRun(char)) missed.push(code.toString(16));
  }
  expect(missed).toEqual([]);
});

it('shortens each long run and leaves the rest as it is', () => {
  const run = (length: number) => `e${'\u0301'.repeat(length)}`;
  expect(shortenRuns(`${run(3)} ${run(9)} x`, 3)).toBe(`${run(3)} ${run(3)} x`);
});

it.each(['\u200b', '\u200c', '\u200d', '\u2060', '\u00ad'])(
  'counts marks on both sides of an invisible character together: %j',
  (unseen) => {
    const pile = `\u0301\u0301${unseen}`;
    expect(shortenRuns(`e${pile.repeat(5)}x`, 3)).toBe(`e${pile}\u0301${unseen.repeat(4)}x`);
  },
);

it.each(['👩‍❤️‍💋‍👨', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'क्‍ष', 'می‌خواهم'])('leaves %s as it is', (text) => {
  expect(shortenRuns(text, 3)).toBe(text);
});
