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
