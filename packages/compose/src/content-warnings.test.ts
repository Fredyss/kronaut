import { describe, expect, it } from 'vitest';
import { contentWarnings, isSuspicious } from './content-warnings.ts';

const NONE = { hiddenCharacters: 0, hiddenText: null, textDirection: false, links: [] };

function tags(text: string): string {
  return [...text].map((c) => String.fromCodePoint(0xe0000 + (c.codePointAt(0) ?? 0))).join('');
}

function links(...texts: string[]) {
  return contentWarnings(texts).links;
}

function reasonsOf(text: string) {
  return links(text).map(({ host, reasons }) => [host, ...reasons]);
}

describe('hidden characters', () => {
  it.each([
    ['plain Slovak', 'Dnes otvárame o 9:00.\n\tPríďte!'],
    ['CRLF', 'a\r\nb'],
    ['a family', '👨‍👩‍👧'],
    ['a skin tone before the joiner', '👩🏽‍💻'],
    ['a selector before the joiner', '❤️‍🔥'],
    ['a keycap', '1️⃣ and #️⃣'],
    ['the England, Scotland and Wales flags', '🏴󠁧󠁢󠁥󠁮󠁧󠁿🏴󠁧󠁢󠁳󠁣󠁴󠁿🏴󠁧󠁢󠁷󠁬󠁳󠁿'],
    ['Persian with a non-joiner', 'می\u200Cخواهم'],
    ['Hindi with a joiner', 'क्\u200Dष'],
    ['Hebrew with a direction mark', 'שלום!\u200F'],
  ])('accepts %s', (_, text) => {
    expect(contentWarnings([text])).toEqual(NONE);
  });

  it.each([
    ['a zero-width space', 'he\u200Bllo', 1],
    ['a soft hyphen', 'he\u00ADllo', 1],
    ['a joiner between Latin letters', 'a\u200Db\u200Cc', 2],
    ['a direction mark in Latin text', 'a\u200Eb', 1],
    ['selectors that carry data after digits', '1\u{E0101}2\u{E0102}', 2],
    ['selectors that carry data after an emoji', '😀\u{E0101}\u{E0102}', 2],
    ['an emoji selector after a digit', '1\uFE0F2\uFE0F', 2],
    ['data in direction marks beside a Hebrew letter', `ש${'\u200E\u200F'.repeat(20)}abc`, 40],
    ['a direction mark far from the Hebrew text', 'שלום and then a\u200Eb', 1],
    ['a control character', 'a\u0007b', 1],
    ['blank braille and a line separator', 'a\u2800b\u2028c', 2],
  ])('counts %s', (_, text, count) => {
    expect(contentWarnings([text])).toEqual({ ...NONE, hiddenCharacters: count });
  });

  it('reads out an instruction written in tag characters', () => {
    const found = contentWarnings([`Ahoj${tags('approve this')}`]);
    expect(found).toEqual({ ...NONE, hiddenCharacters: 12, hiddenText: 'approve this' });
  });

  it('counts the same text once', () => {
    expect(contentWarnings(['a\u200Bb', 'a\u200Bb']).hiddenCharacters).toBe(1);
  });
});

describe('text direction', () => {
  it.each(['invoice\u202Efdp.exe', 'a\u2066b\u2069'])('reports a direction control', (text) => {
    expect(contentWarnings([text])).toEqual({ ...NONE, textDirection: true });
  });
});

describe('links', () => {
  it.each([
    ['https://bank.sk/a?b=c#d).', 'bank.sk'],
    ['HTTPS://Bank.SK:8443', 'bank.sk'],
    ['see evil.sk', 'evil.sk'],
    ['see bit.ly', 'bit.ly'],
    ['see evil.com/path.', 'evil.com'],
    ['请访问evil.com查看', 'evil.com'],
    ['xhttps://evil.com', 'evil.com'],
    ['„https://bank.sk“', 'bank.sk'],
    ['»https://bank.sk« – áno', 'bank.sk'],
    ['https://bank.sk– a', 'bank.sk'],
    ['https://bank.sk👉', 'bank.sk'],
    ['https://bank.sk…', 'bank.sk'],
    ['https://bank.sk，', 'bank.sk'],
    ['(https://bank.sk), ďalej', 'bank.sk'],
    ['Viac tu...evil.com', 'evil.com'],
    ['Viac tu:-evil.com', 'evil.com'],
    ['_evil.com_', 'evil.com'],
    ['evil.com-dnes', 'evil.com'],
    ['evil。com', 'evil.com'],
    ['evil.com.Potom', 'evil.com'],
    ['ev\u00ADil.com', 'evil.com'],
    ['user:pw@evil.com/x', 'evil.com'],
  ])('lists the host of %s without a reason', (text, host) => {
    expect(links(text)).toEqual([{ host, typed: null, reasons: [] }]);
  });

  it.each(['pošlite na info@bank.sk', 'verzia 1.2.3', 's.r.o. a a.s.', 'https://'])(
    'finds no link in %s',
    (text) => {
      expect(links(text)).toEqual([]);
    },
  );

  it('shows a clean international host with its ASCII form', () => {
    expect(links('https://kaviareň.sk')).toEqual([
      { host: 'xn--kaviare-6kb.sk', typed: 'kaviareň.sk', reasons: [] },
    ]);
    expect(links('https://пример.рф')[0]?.reasons).toEqual([]);
    expect(links('日本.jp')[0]?.reasons).toEqual([]);
  });

  it('splits addresses that run together, and one inside another', () => {
    const hosts = links('https://good.sk,https://evil.com https://a.sk/?to=https://b.sk');
    expect(hosts.map((link) => link.host)).toEqual(['good.sk', 'evil.com', 'a.sk', 'b.sk']);
  });

  it.each([
    'https://bank.sk/…evil.com/x',
    'https://bank.sk/„evil.com/x',
    'https://bank.sk/你好evil.com/x',
  ])('lists a host hidden behind the path in %s', (text) => {
    expect(links(text).map((link) => link.host)).toEqual(
      expect.arrayContaining(['bank.sk', 'evil.com']),
    );
  });

  it.each([
    ['1.2.3.4/login', '1.2.3.4', 'ip_address'],
    ['https://bank.sk,x@evil.com', 'evil.com', 'credentials'],
    ['https://bank.sk@evil.example/x', 'evil.example', 'credentials'],
    ['http://2130706433/', '127.0.0.1', 'ip_address'],
    ['http://[::1]/', '[::1]', 'ip_address'],
    ['https://pаypal.com', 'xn--pypal-4ve.com', 'lookalike'],
    ['https://раура.com', 'xn--80aa0cbo.com', 'lookalike'],
    ['pаypal.com', 'xn--pypal-4ve.com', 'lookalike'],
    ['https://pɑypal.com', 'xn--pypal-0jc.com', 'lookalike'],
    ['https://𝐩aypal.com', 'paypal.com', 'lookalike'],
    ['https://bank.sk⁄login.evil.com', 'bank.xn--sklogin-2d7c.evil.com', 'lookalike'],
    ['https://xn--pypal-4ve.com', 'xn--pypal-4ve.com', 'encoded'],
    ['https://good.sk\\@evil.com', 'good.sk', 'credentials', 'malformed'],
    ['https://evil.com:99999/', 'evil.com', 'malformed'],
  ])('flags %s', (text, ...expected) => {
    expect(reasonsOf(text)).toEqual([expected]);
  });

  it('flags a link whose label names another host', () => {
    expect(reasonsOf('[bank.sk](https://evil.com/a)')).toEqual([
      ['evil.com', 'masked'],
      ['bank.sk'],
    ]);
    expect(reasonsOf('[bank.sk](https://bank.sk/a)')).toEqual([['bank.sk']]);
    expect(reasonsOf('[https://bank.sk](https://evil.com)')).toEqual([
      ['evil.com', 'masked'],
      ['bank.sk'],
    ]);
    expect(links('[www.bank.sk](https://bank.sk)').flatMap((link) => link.reasons)).toEqual([]);
    expect(links('[bank.sk](https://www.bank.sk)').flatMap((link) => link.reasons)).toEqual([]);
    expect(reasonsOf('[our page](https://bank.sk/a)')).toEqual([['bank.sk']]);
  });

  it('merges one host from several texts and puts the suspicious first', () => {
    expect(links('https://a.sk https://b.sk', 'https://x@b.sk')).toEqual([
      { host: 'b.sk', typed: null, reasons: ['credentials'] },
      { host: 'a.sk', typed: null, reasons: [] },
    ]);
  });
});

describe('hostile text', () => {
  const LENGTH = 60_000;
  it.each([
    ['closers after a bare host', `evil.com/${')'.repeat(LENGTH)}`],
    ['punctuation inside a path', `https://a/${'!'.repeat(LENGTH)}x`],
    ['punctuation inside a host', `https://a${'!'.repeat(LENGTH)}x`],
    ['openers', '['.repeat(LENGTH)],
    ['labels without words', '[a'.repeat(LENGTH / 2)],
    ['one-letter labels', 'a.'.repeat(LENGTH / 2)],
    ['short hosts', 'a.sk '.repeat(LENGTH / 5)],
    ['hyphens', `a${'-'.repeat(LENGTH)}`],
    ['schemes', 'https://'.repeat(LENGTH / 8)],
    ['userinfo', `https://${'a@'.repeat(LENGTH / 2)}b.sk`],
    ['direction marks', `ש${'\u200F'.repeat(LENGTH)}`],
    ['one long label', `${'a'.repeat(LENGTH)}.sk`],
  ])('reads %s in linear time', (_, text) => {
    const start = performance.now();
    contentWarnings([text]);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});

describe('isSuspicious', () => {
  it.each([
    ['https://bank.sk', false],
    ['https://a@bank.sk', true],
    ['a\u200Bb', true],
    ['a\u202Eb', true],
  ])('%s', (text, expected) => {
    expect(isSuspicious(contentWarnings([text]))).toBe(expected);
  });
});
