import { describe, expect, it } from 'vitest';
import { findLinks } from './count.ts';
import { extractXUrls } from './count-x.ts';
import { findHosts } from './link-hosts.ts';

function links(text: string) {
  return findHosts([text]);
}

function reasonsOf(text: string) {
  return links(text).map(({ host, reasons }) => [host, ...reasons]);
}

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

describe('a name before a bare @', () => {
  it.each([
    ['https://bank.sk漢evil.com)@ x'],
    ['https://bank.sk漢evil.com,@ x'],
    ['https://bank.sk漢evil.com“@ x'],
    ['https://bank.sk漢evil.com]@ x'],
    ['https://bank.sk漢evil.com_@ x'],
  ])('lists the longer host in %s', (text) => {
    const { host } = new URL('https://bank.sk漢evil.com');
    expect(reasonsOf(text)).toContainEqual([host, 'malformed']);
  });

  it.each([
    'https://evil.com)@)@ x',
    'https://evil.com)@:80)@ x',
    'https://evil.com_)@ x',
    'https://evil.com@*x@ y',
  ])('names only the real host in %s', (text) => {
    expect(reasonsOf(text)).toEqual([['evil.com', 'malformed']]);
  });

  it.each([
    ['https://[::1]@ x', '[::1]'],
    ['https://[::1])@ x', '[::1]'],
    ['https://[2606:4700::]@,x', '[2606:4700::]'],
    ['https://[2606:4700::])@ x', '[2606:4700::]'],
    ['https://[::]@ x', '[::]'],
    ['[https://[::1]]@ x', '[::1]'],
    ['https://[2606:4700::])]@ x', '[2606:4700::]'],
  ])('keeps a numeric address in %s', (text, host) => {
    expect(reasonsOf(text)).toEqual([[host, 'ip_address', 'malformed']]);
  });

  it.each(['https://u@[fe80::]@ x', 'https://u@[fe80::]]@ x', 'https://[::1]@[fe80::]]@ x'])(
    'keeps a numeric address behind a name in %s',
    (text) => {
      expect(reasonsOf(text)).toEqual([['[fe80::]', 'credentials', 'ip_address', 'malformed']]);
    },
  );

  it('keeps a port that a name follows', () => {
    expect(reasonsOf('https://a@:80evil.com)@ x')).toContainEqual([':80evil.com', 'malformed']);
  });
});

describe('a longer host inside brackets or emphasis', () => {
  it.each([
    '(https://bank.sk漢evil.com)',
    '[https://bank.sk漢evil.com]',
    '_https://bank.sk漢evil.com_',
    '(https://bank.sk\u200B漢evil.com)',
  ])('is listed in %s', (text) => {
    const { host } = new URL('https://bank.sk漢evil.com');
    expect(links(text).map((link) => link.host)).toContain(host);
  });

  it.each([
    ['(https://a.sk,b.sk)', ['a.sk', 'b.sk']],
    ['**https://firma.sk**,**druhy.sk**', ['firma.sk', 'druhy.sk']],
    ['詳細はhttps://example.jp（example.com）', ['example.jp', 'example.com']],
    ['“https://a.com”—“b.com”', ['a.com', 'b.com']],
    ['「https://a.jp」や「b.jp」', ['a.jp', 'b.jp']],
    ['(https://a.sk–b.sk)', ['a.sk', 'b.sk']],
  ])('is not made of two addresses in %s', (text, hosts) => {
    expect(reasonsOf(text)).toEqual(hosts.map((host) => [host]));
  });
});

describe('the address of a Markdown link', () => {
  it('is read when its scheme is escaped', () => {
    expect(reasonsOf('[bank.sk](https:\\/\\/evil.com)')).toContainEqual(['evil.com', 'masked']);
    expect(reasonsOf('[bank.sk](https\\://evil.com)')).toContainEqual(['evil.com', 'masked']);
    expect(reasonsOf('[x](https:\\/\\/user@evil.com)')).toEqual([['evil.com', 'credentials']]);
  });

  it('is compared with the label as a whole', () => {
    const { host } = new URL('https://bank.sk漢evil.com');
    expect(reasonsOf('[bank.sk](https://bank.sk漢evil.com)')).toContainEqual([host, 'masked']);
    expect(reasonsOf('[bank.sk](https://bank.sk/漢evil.com)')).not.toContainEqual([host, 'masked']);
    expect(reasonsOf('[bank.sk](https://bank.sk“)')).toEqual([['bank.sk']]);
  });
});

describe('Greek names under .gr', () => {
  it.each([
    'https://ΚΙΝΗΜΑ.gr',
    'https://ΝΕΑ.gr',
    'https://κατοικια.gr',
    'https://www.ΑΒΒ.gr',
    'https://ΑΒ-1.gr',
  ])('are no lookalikes in %s', (text) => {
    expect(links(text).flatMap((link) => link.reasons)).toEqual([]);
  });

  it.each([
    'https://ΑΒΒ.com',
    'https://ΑΒΒ.evil.gr',
    'https://ΑΒΒ.com.gr',
    'https://Αbb.gr',
    'https://νινα.gr',
    'https://αυτο.gr',
    'https://АВВ.gr',
  ])('leave %s a lookalike', (text) => {
    expect(links(text).flatMap((link) => link.reasons)).toEqual(['lookalike']);
  });
});

describe('hostile addresses', () => {
  const LENGTH = 60_000;
  it.each([
    ['numeric addresses', `https://${'[::1]'.repeat(LENGTH / 5)})@`],
    ['open numeric addresses', `https://${'[:'.repeat(LENGTH / 2)})@`],
    ['bare ports', `https://a${'@:80'.repeat(LENGTH / 4)})@`],
    ['one long bare port', `https://a@:${'8'.repeat(LENGTH)})@`],
    ['closers after a host', `(https://a.sk${')'.repeat(LENGTH)}`],
    ['emoji before a bare sign', `https://a.sk${'👉'.repeat(LENGTH / 2)}@`],
    ['escaped links', String.raw`[a.sk](https:\/\/b.sk) `.repeat(LENGTH / 23)],
    ['a long escaped address', `[a.sk](https:\\/\\/${'漢a'.repeat(LENGTH / 2)}.sk)`],
  ])('are read in linear time: %s', (_, text) => {
    const start = performance.now();
    links(text);
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
