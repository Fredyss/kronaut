import { describe, expect, it } from 'vitest';
import { normalizeEmail, storedSpellings } from './email-address.ts';

const TWO_PART_CAPITALS = ['J\u030C', 'H\u0331', 'T\u0308', 'W\u030A', 'Y\u030A'];

const GREEK = /\p{Script=Greek}/u;
const MARKS = Array.from({ length: 0x70 }, (_, index) => String.fromCodePoint(0x300 + index));

function capitals(): string[] {
  const all = Array.from({ length: 0x20000 }, (_, code) =>
    code >= 0xd800 && code < 0xe000 ? '' : String.fromCodePoint(code),
  );
  return all.filter((letter) => letter.toLowerCase() !== letter);
}

function before(email: string): string {
  return email.trim().normalize('NFC').toLowerCase();
}

function isFound(email: string): boolean {
  const [now, stored] = [normalizeEmail(email), before(email)];
  return now === stored || storedSpellings(now).includes(stored);
}

// Hangul is left out: it has no capitals, and its syllables never change.
function lettersAndMarks() {
  const all = Array.from({ length: 0x30000 }, (_, code) =>
    code >= 0xac00 && code < 0xe000 ? '' : String.fromCodePoint(code),
  ).filter((letter) => /^\p{L}$/u.test(letter));
  const letters = all.filter(
    (letter) => letter.toLowerCase() !== letter || letter.toUpperCase() !== letter,
  );
  const marks = new Set(all.flatMap((letter) => letter.normalize('NFD').match(/\p{M}/gu) ?? []));
  return { letters, marks: [...marks] };
}

describe('normalizeEmail', () => {
  it('gives every capital with every mark a spelling that stays, and keeps those that stayed before', () => {
    const wrong = capitals().flatMap((letter) =>
      ['', ...MARKS]
        .map((mark) => `${letter}${mark}@example.test`)
        .filter((email) => {
          const [now, old] = [normalizeEmail(email), before(email)];
          return normalizeEmail(now) !== now || (before(old) === old && now !== old);
        }),
    );
    expect(wrong).toEqual([]);
  });

  it.each(['jan@žilina.sk', 'Jan@ŽILINA.sk', ' jan@z\u030Cilina.sk ', 'jan@xn--ilina-tib.sk'])(
    'gives %s its one spelling',
    (email) => {
      expect(normalizeEmail(email)).toBe('jan@xn--ilina-tib.sk');
    },
  );

  it.each(TWO_PART_CAPITALS)('changes nothing the second time for %s', (letter) => {
    const once = normalizeEmail(`${letter}ana@example.test`);
    expect(normalizeEmail(once)).toBe(once);
    expect(normalizeEmail(`${letter.toLowerCase()}ana@example.test`)).toBe(once);
  });

  it.each([
    'jan@žilina.sk/x.com',
    'jan@žilina.sk?x',
    'jan@ｇmail.com',
    'jan@gmail.com\uFE0F',
    'jan@gm\u00ADail.com',
    'jan@１２７.10',
    'jan@ž%61.sk',
    'jan',
    'jan@',
  ])('never turns %j into another address', (email) => {
    expect(normalizeEmail(email)).toBe(email);
  });

  it('keeps an accent before the @ and a sharp s in the domain apart from plain letters', () => {
    expect(normalizeEmail('Ján@example.test')).toBe('ján@example.test');
    expect(normalizeEmail('jan@faß.de')).toBe('jan@xn--fa-hia.de');
  });
});

describe('storedSpellings', () => {
  it('knows only one spelling of an ordinary address', () => {
    expect(storedSpellings('ján@example.test')).toEqual(['ján@example.test']);
  });

  it('puts the spelling of today first', () => {
    expect(storedSpellings('jan@xn--ilina-tib.sk')).toEqual([
      'jan@xn--ilina-tib.sk',
      'jan@žilina.sk',
    ]);
  });

  it('finds what was stored before for every letter with every mark, however it was typed', () => {
    const { letters, marks } = lettersAndMarks();
    const missed = letters.flatMap((letter) =>
      ['', ...marks].flatMap((mark) =>
        (GREEK.test(letter) ? [mark, `${mark}\u0345`] : [mark])
          .map((ending) => `${letter}${ending}@example.test`)
          .filter((email) => !isFound(email)),
      ),
    );
    expect(letters.length).toBeGreaterThan(2_000);
    expect(marks.length).toBeGreaterThan(50);
    expect(missed).toEqual([]);
  });

  it('finds such letters in the domain, and beside the same letter in one part', () => {
    const missed = TWO_PART_CAPITALS.flatMap((letter) => [
      `jan@${letter}ana.test`,
      `${letter}a${letter.toLowerCase().normalize('NFC')}@example.test`,
    ]).filter((email) => !isFound(email));
    expect(missed).toEqual([]);
  });

  it('gives a short list for an address full of such letters', () => {
    const email = normalizeEmail(`${'\u01F0'.repeat(200)}@žilina.test`);
    expect(storedSpellings(email).length).toBeLessThanOrEqual(32);
  });

  it.each([
    'jan@xn--ilina-tib.sk/1',
    'jan@xn--ilina-tib.sk?2',
    'jan@xn--ilina-tib.ｓk',
    'jan@xn--ilina-tib.%73k',
    'jan@xn--ilina-tib。sk',
    'jan@xn--ilina\u00AD-tib.sk',
    'jan@example.test/1',
  ])('gives %j no spelling of another address', (email) => {
    expect(storedSpellings(normalizeEmail(email))).toEqual([email]);
  });
});
