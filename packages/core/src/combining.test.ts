import { expect, it } from 'vitest';
import { COMBINING_RUNS } from './combining.ts';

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
