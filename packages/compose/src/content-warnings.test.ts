import { describe, expect, it } from 'vitest';
import { contentWarnings, isSuspicious } from './content-warnings.ts';
import { findLinks } from './count.ts';
import { extractXUrls } from './count-x.ts';

// Each text is a channel of its own.
function contentWarningsOf(texts: readonly string[]) {
  return contentWarnings(texts.map((text) => [text]));
}

const NONE = { hiddenCharacters: 0, hiddenText: null, textDirection: false, links: [] };

function tags(text: string): string {
  return [...text].map((c) => String.fromCodePoint(0xe0000 + (c.codePointAt(0) ?? 0))).join('');
}

function links(...texts: string[]) {
  return contentWarningsOf(texts).links;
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
    expect(contentWarningsOf([text])).toEqual(NONE);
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
    expect(contentWarningsOf([text])).toEqual({ ...NONE, hiddenCharacters: count });
  });

  it('reads out an instruction written in tag characters', () => {
    const found = contentWarningsOf([`Ahoj${tags('approve this')}`]);
    expect(found).toEqual({ ...NONE, hiddenCharacters: 12, hiddenText: 'approve this' });
  });

  it('counts the same text once', () => {
    expect(contentWarningsOf(['a\u200Bb', 'a\u200Bb']).hiddenCharacters).toBe(1);
  });
});

describe('hidden characters in several texts', () => {
  const count = (...texts: string[]) => contentWarningsOf(texts).hiddenCharacters;

  it('count a shared line once, and the lines that differ', () => {
    expect(count('a\u200Bb\nPodpis A', 'a\u200Bb\nPodpis B')).toBe(1);
    expect(count('a\u200Bb\nA\u200B', 'a\u200Bb\nB\u200B')).toBe(3);
  });

  it('count a line one text repeats as often as it stands there', () => {
    expect(count('a\u200Bb\na\u200Bb', 'a\u200Bb')).toBe(2);
  });

  it('keep the letters of a repeated instruction in order', () => {
    const line = `x${tags('ok')}`;
    expect(contentWarningsOf([`${line}\n${line}`]).hiddenText).toBe('okok');
  });

  it('keep each instruction whole when texts share one of its lines', () => {
    const later = ['approve ', 'now', ' please'].map((part) => `a${tags(part)}`).join('\n');
    expect(contentWarningsOf([`a${tags('now')}`, later]).hiddenText).toBe('now approve now please');
  });

  it('keep a part of an instruction that a thread repeats', () => {
    const thread = ['do', ' not ', 'do'].map((part) => `a${tags(part)}`);
    expect(contentWarnings([thread])).toMatchObject({ hiddenText: 'do  not  do' });
    expect(contentWarnings([thread, thread])).toMatchObject({ hiddenText: 'do  not  do' });
  });

  it('count a line that several posts of one thread hold as often as it goes out', () => {
    const thread = ['a\u200Bb', 'a\u200Bb'];
    expect(contentWarnings([thread, ['a\u200Bb']]).hiddenCharacters).toBe(2);
  });

  it('read a direction mark with the line before it', () => {
    expect(count('שלום לכולם!\n\u200F@brand | 2026')).toBe(0);
  });
});

describe('text direction', () => {
  it.each(['invoice\u202Efdp.exe', 'a\u2066b\u2069'])('reports a direction control', (text) => {
    expect(contentWarningsOf([text])).toEqual({ ...NONE, textDirection: true });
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
    ['user:pw@evil.com/x', 'evil.com'],
    ['user@evil.com:8080/x', 'evil.com'],
    ['evil.com@ Ahoj', 'evil.com'],
    ['https://bank.sk。', 'bank.sk'],
    ['https://bank.sk｡', 'bank.sk'],
    ['„https://bank.sk:8443“', 'bank.sk'],
  ])('lists the host of %s without a reason', (text, host) => {
    expect(links(text)).toEqual([{ host, typed: null, reasons: [] }]);
  });

  it.each([
    'pošlite na info@bank.sk',
    'info@bank.sk: ozvite sa',
    'verzia 1.2.3',
    'verzia 1.2.3.4: opravy',
    'je to 1.2.3.4?',
    's.r.o. a a.s.',
    'https://',
    'https://@',
    'https://:80/x',
    'https://\u200B ',
  ])('finds no link in %s', (text) => {
    expect(links(text)).toEqual([]);
  });

  it('shows a clean international host with its ASCII form', () => {
    expect(links('https://kaviareň.sk')).toEqual([
      { host: 'xn--kaviare-6kb.sk', typed: 'kaviareň.sk', reasons: [] },
    ]);
    expect(links('https://пример.рф')[0]?.reasons).toEqual([]);
    expect(links('日本.jp')[0]?.reasons).toEqual([]);
    expect(links('https://ısı.com.tr')[0]?.reasons).toEqual([]);
    expect(links('https://kapalıçarşı.istanbul')[0]?.reasons).toEqual([]);
    expect(links('https://kapalıçarşı.ist')[0]?.reasons).toEqual([]);
    expect(links('https://νέα.gr')[0]?.reasons).toEqual([]);
    expect(links('https://κινημα.gr')[0]?.reasons).toEqual([]);
    expect(links('https://Τεχνη.gr')[0]?.reasons).toEqual([]);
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
    ['1.2.3.4:8080/login', '1.2.3.4', 'ip_address'],
    ['1.2.3.4?a=b', '1.2.3.4', 'ip_address'],
    ['„https://1.2.3.4“', '1.2.3.4', 'ip_address'],
    ['http://2130706433/', '127.0.0.1', 'ip_address'],
    ['http://[::1]/', '[::1]', 'ip_address'],
    ['https://pаypal.com', 'xn--pypal-4ve.com', 'lookalike'],
    ['https://раура.com', 'xn--80aa0cbo.com', 'lookalike'],
    ['pаypal.com', 'xn--pypal-4ve.com', 'lookalike'],
    ['https://pɑypal.com', 'xn--pypal-0jc.com', 'lookalike'],
    ['https://𝐩aypal.com', 'paypal.com', 'lookalike'],
    ['https://bank.sk⁄login.evil.com', 'bank.xn--sklogin-2d7c.evil.com', 'lookalike'],
    ['https://ΑΒΒ.com', 'xn--mxaca.com', 'lookalike'],
    ['https://Ζοοτ.com', new URL('https://Ζοοτ.com').host, 'lookalike'],
    ['https://օոս.com', 'xn--mbbkw.com', 'lookalike'],
    ['https://οո.com', 'xn--0xa69f.com', 'lookalike'],
    ['https://ⲁpple.com', 'xn--pple-k89b.com', 'lookalike'],
    ['https://ꓮpple.com', 'xn--pple-p25o.com', 'lookalike'],
    ['https://Ꭺpple.com', 'xn--pple-49t.com', 'lookalike'],
    ['https://ꭺꮲ.com', 'xn--g9d6i.com', 'lookalike'],
    ['https://paypaı.com', 'xn--paypa-r4a.com', 'lookalike'],
    ['https://xn--pypal-4ve.com', 'xn--pypal-4ve.com', 'encoded'],
    ['https://good.sk\\@evil.com', 'good.sk', 'credentials', 'malformed'],
    ['https://evil.com:99999/', 'evil.com', 'malformed'],
    ['https://evil.com@', 'evil.com', 'malformed'],
    ['https://evil.com@ Ahoj', 'evil.com', 'malformed'],
    ['https://evil.com@/x', 'evil.com', 'malformed'],
    ['https://evil.com:80@ x', 'evil.com', 'malformed'],
    ['https://evil.com@:80/x', 'evil.com', 'malformed'],
    ['„https://evil.com“@ x', 'evil.com', 'malformed'],
    ['https://evil.com)@ x', 'evil.com', 'malformed'],
    ['https://evil.com,x@ Ahoj', 'evil.com', 'malformed'],
    ['https://evil.com@)@ x', 'evil.com', 'malformed'],
    ['https://a@evil.com“@ x', 'evil.com', 'credentials', 'malformed'],
    ['https://ѵ.com', new URL('https://ѵ.com').host, 'lookalike'],
    ['https://Ѵ.com', new URL('https://Ѵ.com').host, 'lookalike'],
    ['https://լօօ.com', new URL('https://լօօ.com').host, 'lookalike'],
    ['https:///evil.com/', 'evil.com', 'malformed'],
    ['https:////evil.com', 'evil.com', 'malformed'],
    ['https:///@evil.com/x', 'evil.com', 'credentials', 'malformed'],
  ])('flags %s', (text, ...expected) => {
    expect(reasonsOf(text)[0]).toEqual(expected);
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

  it.each([
    '[bank\\.sk](https://evil.com)',
    '[Pozri [bank.sk]](https://evil.com)',
    '[Pozri\nbank.sk](https://evil.com)',
  ])('flags a label that names another host in %j', (text) => {
    expect(reasonsOf(text)).toContainEqual(['evil.com', 'masked']);
  });

  it.each([
    ['[12月25日example.jp](https://example.jp)'],
    ['[X公式example.jp](https://example.jp)'],
  ])('takes no text before the host in a label for another host in %s', (text) => {
    expect(links(text).flatMap((link) => link.reasons)).toEqual([]);
  });

  it.each([
    '[bank.sk](https://evil漢bank.sk)',
    '[bank.sk](https://漢bank.sk/login)',
    '[https://bank.sk](https://漢bank.sk)',
  ])('flags a label that shows only the end of the real host in %s', (text) => {
    const { host } = new URL(/https:\/\/[^/)]*漢bank\.sk/.exec(text)?.[0] ?? '');
    expect(reasonsOf(text)).toContainEqual([host, 'masked']);
  });

  it('lists only the host after ordinary full-width text', () => {
    expect(reasonsOf('XのＵＲＬはexample.com')).toEqual([['example.com']]);
  });

  it('flags another host beside the real one in a label that changes script', () => {
    expect(reasonsOf('[bank.sk漢evil.com](https://evil.com)')).toContainEqual([
      'evil.com',
      'masked',
    ]);
  });

  it.each(['„https://evil.com“@ x', 'https://evil.com)@ x', 'https://evil.com,x@ Ahoj'])(
    'names no host that does not exist in %s',
    (text) => {
      expect(links(text).map((link) => link.host)).toEqual(['evil.com']);
    },
  );

  it.each([
    ['https://evil.com“bank.sk@ x', 'evil.com“bank.sk'],
    ['(https://bank.sk漢evil.com@)', 'bank.sk漢evil.com'],
    ['(https://bank.sk“evil.com@)', 'bank.sk“evil.com'],
    ['(https://bank.sk,evil.com@)', 'bank.sk,evil.com'],
    ['https://bank.sk漢evil.com@:80) x', 'bank.sk漢evil.com'],
    ['https://bank.sk漢evil.com@/x', 'bank.sk漢evil.com'],
  ])('flags the longer host that a bare @ ends in %s', (text, whole) => {
    const { host } = new URL(`https://${whole}`);
    expect(links(text).find((link) => link.host === host)?.reasons).toContain('malformed');
  });

  it('flags a label that shows only the start of a host before a bare @', () => {
    const { host } = new URL('https://bank.sk漢evil.com');
    expect(reasonsOf('[bank.sk](https://bank.sk漢evil.com@)')).toContainEqual([
      host,
      'masked',
      'malformed',
    ]);
  });

  it('reads the address of a Markdown link without its backslash escapes', () => {
    expect(links('[ponuka](https://evil\\.com/x)')).toContainEqual({
      host: 'evil.com',
      typed: null,
      reasons: [],
    });
    expect(reasonsOf('[bank.sk](https://evil\\.com/x)')).toContainEqual(['evil.com', 'masked']);
    expect(reasonsOf('[x](https://bank.sk\\@evil.com)')).toContainEqual([
      'evil.com',
      'credentials',
    ]);
  });

  it('flags a masked link however many spaces stand before its address', () => {
    const text = `[bank.sk](${' '.repeat(200)}https://evil.com)`;
    expect(reasonsOf(text)).toContainEqual(['evil.com', 'masked']);
  });

  it('names no host for a label whose link leads nowhere', () => {
    expect(reasonsOf('[bank.sk](https://@)')).toEqual([['bank.sk']]);
  });

  it('checks the inner of two nested links, which is the one that works', () => {
    const found = reasonsOf('[x [bank.sk](https://evil.com) y](https://bank.sk)');
    expect(found).toEqual([['evil.com', 'masked'], ['bank.sk']]);
  });

  it('merges one host from several texts and puts the suspicious first', () => {
    expect(links('https://a.sk https://b.sk', 'https://x@b.sk')).toEqual([
      { host: 'b.sk', typed: null, reasons: ['credentials'] },
      { host: 'a.sk', typed: null, reasons: [] },
    ]);
  });
});

describe('links beside other text', () => {
  function hosts(text: string): string[] {
    return links(text).map((link) => link.host);
  }

  it.each([
    ['at the end of a line', 'Viac na evil.com\nĎakujeme', ['evil.com']],
    ['at the start of a line', 'Ahoj\nevil.com', ['evil.com']],
    ['on two lines', 'evil.com\nbank.sk', ['evil.com', 'bank.sk']],
    ['after a sentence and a line break', 'Dobrý deň.\nevil.com', ['evil.com']],
    ['after a tab', 'Ahoj\tevil.com', ['evil.com']],
    ['in numbers after a line break', 'Ahoj\n1.2.3.4/login', ['1.2.3.4']],
    ['in Chinese', '访问evil.sk查看', ['evil.sk']],
    ['in Japanese', '詳細はbit.lyへ', ['bit.ly']],
    ['after Chinese', '请访问evil.io', ['evil.io']],
    ['after a Hebrew prefix', 'בevil.com', ['evil.com']],
    ['before an arrow', 'https://bank.sk→', ['bank.sk']],
  ])('lists exactly the host %s', (_, text, expected) => {
    expect(links(text)).toEqual(
      expected.map((host) => expect.objectContaining({ host, typed: null })),
    );
  });

  it.each([
    ['ev\u00ADil.com', 'evil.com'],
    ['my\u200Bbank.sk/x', 'bank.sk'],
    ['visit\u200Bevil.com', 'evil.com'],
    ['evil.com\u200Bnow', 'evil.com'],
    ['https://bank.sk/•evil.sk', 'evil.sk'],
    ['https://bank.sk[evil.com', 'evil.com'],
    ['https://bank.sk/ש,evil.com/x', 'evil.com'],
  ])('lists the hidden host of %j', (text, host) => {
    expect(hosts(text)).toContain(host);
  });

  it.each([
    'https://bank.sk👉@evil.com',
    'https://bank.sk👉@evil.com/',
    'https://bank.sk[x]@evil.com/',
    'https://[bank.sk]@evil.com/',
    '„https://bank.sk@evil.com“',
    'https://bank.sk`@evil.com',
    'https://bank.sk`@evil.com/',
  ])('sees through the name before the host in %s', (text) => {
    expect(reasonsOf(text)[0]).toEqual(['evil.com', 'credentials']);
  });

  it.each([
    'https://bank.sk登录.com/a',
    'https://bank.sk登录.com:443/a',
    'https://bank.sk登录.com\\a',
    'https://bank.sk登录.c%6fm/a',
  ])('lists where %s leads, not only the name it starts with', (text) => {
    expect(hosts(text)).toContain(new URL('https://bank.sk登录.com').host);
  });

  it('flags the real host when a port follows a name before the @', () => {
    const { host } = new URL('https://bank.sk登录.com');
    expect(reasonsOf('https://x@bank.sk登录.com:443/a')).toContainEqual([host, 'credentials']);
  });

  const BETWEEN = [
    ...' \n\t.,;:!?-_~*|/\\()[]{}<>"\'`^=+&%$#•→←·…–—„“”‘’«»›、。，：⁄∕／★™©€№½١שعกक한あ漢αбñ👉',
  ].concat(
    '\u00A0',
    '\u00AD',
    '\u0085',
    '\u200B',
    '\u200D',
    '\u2028',
    '\u202E',
    '\u2060',
    '\uFEFF',
  );
  const SHAPES = [
    (c: string) => `evil.com${c}x`,
    (c: string) => `x${c}evil.com`,
    (c: string) => `evil.com${c}bank.com/a`,
    (c: string) => `https://bank.com${c}evil.com/x`,
    (c: string) => `https://bank.com${c}evil.com:443/x`,
    (c: string) => `https://bank.com${c}evil.com\\x`,
    (c: string) => `https://bank.com${c}evil.c%6fm/x`,
    (c: string) => `https://bank.com${c}@evil.com`,
    (c: string) => `https://evil.com@${c}x`,
    (c: string) => `https://evil.com${c}@ x`,
    (c: string) => `evil.com@${c}x`,
    (c: string) => `https://${c}evil.com`,
    (c: string) => `https://bank.com/${c}evil.com/x`,
    (c: string) => `https://bank.com/a${c}https://evil.com`,
  ];

  it.each(BETWEEN)('lists or flags every link a network would make around %j', (char) => {
    for (const shape of SHAPES) {
      const text = shape(char);
      const found = links(text);
      const flagged = found.some((link) => link.reasons.length > 0);
      for (const url of [...extractXUrls(text).map((link) => link.url), ...findLinks(text)]) {
        const address = url.replace(/^(?!https?:)/i, 'http://');
        if (!URL.canParse(address)) continue;
        const host = new URL(address).hostname;
        expect(flagged || found.some((link) => link.host === host), `${text} → ${host}`).toBe(true);
      }
    }
  });
});

describe('hostile text', () => {
  it('never cuts a long host in the middle of a character', () => {
    const [link] = links(`https://${'a'.repeat(252)}😀`);
    expect([link?.host.isWellFormed(), link?.typed?.isWellFormed() ?? true]).toEqual([true, true]);
  });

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
    ['invisible characters', `a${'\u200B'.repeat(LENGTH)}.sk`],
    ['changing scripts', 'a漢'.repeat(LENGTH / 2)],
    ['userinfo', `https://${'a@'.repeat(LENGTH / 2)}b.sk`],
    ['direction marks', `ש${'\u200F'.repeat(LENGTH)}`],
    ['signs without a host', `https://a${'@'.repeat(LENGTH)}x.`],
    ['nested labels', '[[a]'.repeat(LENGTH / 4)],
    ['long nested labels', `[[${'a'.repeat(98)}]`.repeat(LENGTH / 101)],
    ['escapes in a label', `[${'\\'.repeat(LENGTH)}`],
    ['spaces before an address', `${'['.repeat(500)}a](${' '.repeat(LENGTH)}`],
    ['many addresses of spaces', `[a](${' '.repeat(100)}`.repeat(LENGTH / 104)],
    ['brackets before a bare sign', `https://a${'@)'.repeat(LENGTH / 2)}@`],
    ['many lines', 'a\u200B\n'.repeat(LENGTH / 3)],
    ['one long label', `${'a'.repeat(LENGTH)}.sk`],
  ])('reads %s in linear time', (_, text) => {
    const start = performance.now();
    contentWarningsOf([text]);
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
    expect(isSuspicious(contentWarningsOf([text]))).toBe(expected);
  });
});
