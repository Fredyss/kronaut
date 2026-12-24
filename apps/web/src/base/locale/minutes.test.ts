import { describe, expect, it } from 'vitest';
import { minutesText } from './minutes.ts';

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
