import { describe, expect, it } from 'vitest';
import { minutesText, watchText } from './minutes.ts';

const plain = (locale: string, total: number) => minutesText(locale, total).replace(/\s/g, ' ');

describe('minutesText', () => {
  it.each([
    ['en', 1, '1 min'],
    ['en', 60, '1 hr'],
    ['en', 125, '2 hr 5 min'],
    ['en', 1440, '24 hr'],
    ['sk', 125, '2 h, 5 min'],
    ['cs', 125, '2 h 5 min'],
  ])('says %s %i as %s', (locale, total, text) => {
    expect(plain(locale, total)).toBe(text);
  });
});

describe('watchText', () => {
  it.each([
    ['en', 0, '0 sec'],
    ['en', 8432, '8.4 sec'],
    ['sk', 8432, '8,4 s'],
    ['en', 59_960, '1 min'],
    ['en', 59_990, '1 min'],
    ['en', 59_400, '59.4 sec'],
    ['en', 61_000, '1 min 1 sec'],
    ['cs', 61_000, '1 min 1 s'],
    ['en', 3_599_700, '1 hr'],
    ['en', 12_300_000, '3 hr 25 min'],
    ['en', 3_600_000_000, '1,000 hr'],
  ])('says %s %i ms as %s', (locale, ms, text) => {
    expect(watchText(locale, ms).replace(/\s/g, ' ')).toBe(text);
  });
});
