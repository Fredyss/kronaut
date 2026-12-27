import { describe, expect, it } from 'vitest';
import { type KnownReferences, unknownReferences } from './unknown-references.ts';

const NOTHING: KnownReferences = { texts: [], domains: [], website: null };

function links(text: string, known: Partial<KnownReferences> = {}) {
  return unknownReferences([text], { ...NOTHING, ...known }).links;
}

function contacts(text: string, brief = '') {
  return unknownReferences([text], { ...NOTHING, texts: [brief] }).contacts;
}

describe('links', () => {
  it.each([
    ['the same address', 'Viac: https://shop.sk/akcia', 'https://shop.sk/akcia'],
    ['without the scheme', 'Viac: shop.sk/akcia.', 'https://shop.sk/akcia'],
    ['with www', 'https://www.shop.sk/akcia', 'shop.sk/akcia'],
    ['in another case of the host', 'https://Shop.SK/akcia', 'https://shop.sk/akcia'],
    ['in brackets', '(https://shop.sk/akcia)', 'https://shop.sk/akcia'],
    ['written oddly in both', 'xhttps://shop.sk\\@evil.sk', 'xhttps://shop.sk\\@evil.sk'],
  ])('knows an address of the brief: %s', (_, text, brief) => {
    expect(links(text, { texts: [brief] })).toEqual([]);
  });

  it.each([
    ['another path', 'https://shop.sk/akcia2', 'https://shop.sk/akcia'],
    ['a path on a known host', 'https://shop.sk/x', 'shop.sk'],
    ['a query', 'shop.sk?to=evil', 'shop.sk'],
    ['another case of the path', 'https://bit.ly/ABC', 'https://bit.ly/abc'],
    ['a longer host', 'https://shop.sk.evil.com/akcia', 'https://shop.sk/akcia'],
    ['another port', 'https://shop.sk:8443/akcia', 'https://shop.sk/akcia'],
    ['a name before the host', 'https://a@shop.sk/akcia', 'https://shop.sk/akcia'],
    ['a letter before the scheme', 'xhttps://shop.sk/evil', 'shop.sk'],
  ])('flags %s', (_, text, brief) => {
    expect(links(text, { texts: [brief] })).not.toEqual([]);
  });

  it('knows hosts equal to or under an approved domain or the website', () => {
    const known = { domains: ['shop.sk', 'https://žena.sk'], website: 'https://www.client.com/en' };
    const text = 'shop.sk/a https://eshop.shop.sk/b https://žena.sk/c client.com/d blog.client.com';
    expect(links(text, known)).toEqual([]);
    expect(links('https://notshop.sk https://client.com.evil.io', known)).toEqual([
      'https://notshop.sk',
      'https://client.com.evil.io',
    ]);
  });

  it.each([
    ['https://facebook.com/evil', { domains: ['facebook.com'] }],
    ['https://m.facebook.com/evil', { domains: ['facebook.com'] }],
    ['https://bit.ly/evil', { domains: ['bit.ly'] }],
    ['https://linktr.ee/evil', { website: 'https://linktr.ee/client' }],
    ['https://docs.google.com/forms/evil', { domains: ['google.com'] }],
    ['https://calendly.com/evil', { website: 'https://calendly.com/client' }],
    ['https://evil.azurewebsites.net', { domains: ['azurewebsites.net'] }],
    ['https://evil.github.io', { domains: ['github.io'] }],
    ['https://evil.co.uk', { domains: ['co.uk'] }],
    ['https://evil.sk', { domains: ['sk'] }],
  ])('never knows a shared host by its name alone: %s', (text, known) => {
    expect(links(text, known)).toEqual([text]);
  });

  it('knows a website on a shared host by its whole address, and a name of its own there', () => {
    expect(links('linktr.ee/client', { website: 'https://linktr.ee/client' })).toEqual([]);
    expect(links('https://client.github.io/x', { domains: ['client.github.io'] })).toEqual([]);
  });

  it.each(['访问evil.sk查看', '[klik](https://evil.sk/x)', 'ev\u00ADil.sk', 'https:///evil.sk'])(
    'flags a link that is written to be missed: %j',
    (text) => {
      expect(links(text)).not.toEqual([]);
    },
  );

  it.each([
    'https://shop.sk/,evil.com',
    '(https://shop.sk/),evil.com',
    'https://shop.sk/，evil.com',
  ])('flags a link glued to one of an own host: %s', (text) => {
    expect(links(text, { domains: ['shop.sk'] })).toEqual(['evil.com']);
  });

  it('knows an address with a comma that the brief holds', () => {
    const text = 'https://news.sk/clanok,evil.com';
    expect(links(text, { texts: [text] })).toEqual([]);
    expect(links('https://news.sk/clanok', { texts: [text] })).not.toEqual([]);
  });

  it.each(['!', "'.", '…)'])('trims a long run of %j at the end of a link in no time', (mark) => {
    const run = mark.repeat(200_000);
    const start = performance.now();
    expect(links(`https://evil.sk/${run}`)).toEqual(['https://evil.sk/']);
    expect(links(`https://evil.sk/${run}x`)).toHaveLength(1);
    expect(performance.now() - start).toBeLessThan(2_000);
  });

  it('names each link once and takes no sentence for one', () => {
    expect(links('evil.sk a https://evil.sk/ a zas evil.sk. Ahoj.Ako sa máte? 3.5 kg')).toEqual([
      'evil.sk',
    ]);
  });
});

describe('contacts', () => {
  it.each([
    ['an email', 'Píšte na Info@Shop.sk.', 'Info@Shop.sk'],
    ['a phone', 'Volajte +421 903 123 456!', '+421 903 123 456'],
    ['a local phone', 'Tel. 0903/123 456', '0903/123 456'],
    ['a phone in brackets', '(02) 5555-1234', '(02) 5555-1234'],
    ['a mention', 'Sledujte @shop_sk.', '@shop_sk'],
    ['a mention after a dot', 'Tu.@evil', '@evil'],
    ['a mention with a server', '@shop@mastodon.example', '@shop@mastodon.example'],
    ['a phone with other separators', 'Tel. 0903*123|456', '0903*123|456'],
    ['a phone with dots in the middle', '0903·123·456', '0903·123·456'],
    ['a phone glued to a letter', 'c0903123456', '0903123456'],
    ['a phone in other digits', '٠٩٠٣١٢٣٤٥٦', '٠٩٠٣١٢٣٤٥٦'],
    ['a phone that only looks like a date', '55.12.3456', '55.12.3456'],
    ['a mention glued to a link', '[Viac](https://shop.sk/)@evil', '@evil'],
    ['an email glued to a link', '(https://shop.sk/),info@evil.com', 'info@evil.com'],
    ['a phone glued to a link', 'https://shop.sk/)+421903123456', '+421903123456'],
    ['full-width characters', '＠evil', '@evil'],
    ['an email broken by a hidden character', 'a@ev\u200Bil.sk', 'a@evil.sk'],
  ])('flags %s that the brief lacks', (_, text, shown) => {
    expect(contacts(text)).toEqual([shown]);
  });

  it('knows a contact of the brief whole, however it is spaced', () => {
    const brief = 'info@shop.sk, 00421 903 123 456, @Shop';
    expect(contacts('INFO@shop.sk +421903123456 @shop', brief)).toEqual([]);
    expect(contacts('xinfo@shop.sk +4219031234567 @shop2', brief)).toEqual([
      'xinfo@shop.sk',
      '@shop2',
      '+4219031234567',
    ]);
  });

  it('takes no date, time or amount for a phone', () => {
    const text = '24.12.2026, 24. 12. 2026, 2026-12-24, 10:00-18:00, 1 500 000 ks, 12.500.000';
    expect(contacts(text)).toEqual([]);
  });

  it.each([
    '24.12.2026 18:00',
    '2026-12-24 18:00',
    '2026-12-24T18:00',
    'Od 24.12.2026 - 26.12.2026',
    '24.12.2026-26.12.2026',
    '24.12.-26.12.2026',
    '24.12.2026 1200 ks',
  ])('takes no date with a time, and no range, for a phone: %s', (text) => {
    expect(contacts(text)).toEqual([]);
  });

  it('leaves the numbers inside a link to the link', () => {
    expect(contacts('https://shop.sk/0903123456/@kto')).toEqual([]);
  });
});
