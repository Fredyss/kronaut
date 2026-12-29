import { canonicalizeDoc } from '@kronaut/compose';
import { defineRoute } from '@kronaut/contract';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { hasLongMarkRun } from './combining-marks.ts';
import { parseInput } from './input.ts';

const marks = (count: number) => '\u0301\u0316'.repeat(count / 2);
const docOf = (texts: readonly string[]) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: texts.map((text) => ({ type: 'text', text })) }],
});

describe('long runs of combining marks in a request body', () => {
  it('lets ordinary text through', () => {
    const texts = [
      'Příliš žluťoučký kůň'.normalize('NFD'),
      'क्षेत्रीय हिन्दी',
      'ก็ที่นี่',
      'שָׁלוֹם',
      '안녕하세요 반갑습니다'.normalize('NFD').repeat(100),
      '\u2764\uFE0F'.repeat(500),
      'नि\n'.repeat(500),
    ];
    for (const text of texts) expect(hasLongMarkRun({ text }), text).toBe(false);
    expect(hasLongMarkRun({ rows: Array.from({ length: 5000 }, () => texts[0]) })).toBe(false);
    for (const body of [undefined, null, 1, true, '', {}, []]) {
      expect(hasLongMarkRun(body)).toBe(false);
    }
  });

  it('refuses more than 100 marks in a row, wherever the string sits', () => {
    expect(hasLongMarkRun({ text: `a${marks(100)}` })).toBe(false);
    expect(hasLongMarkRun({ text: `a${marks(102)}` })).toBe(true);
    expect(hasLongMarkRun([{ deep: { list: ['ok', `a${marks(102)}b`] } }])).toBe(true);
  });

  it('sees a run that invisible characters break up', () => {
    expect(hasLongMarkRun({ text: `a${`${marks(50)}\u200B`.repeat(3)}` })).toBe(true);
  });

  it('counts a run split over text nodes, which the stored document joins', () => {
    const split = docOf(['a', ...Array.from({ length: 10 }, () => marks(50))]);
    expect(canonicalizeDoc(split).content[0]?.content).toHaveLength(1);
    expect(hasLongMarkRun(split)).toBe(true);
    expect(hasLongMarkRun(docOf(['a', marks(50), 'b', marks(50)]))).toBe(false);
  });

  it('sees a run whose text nodes join through halves of a surrogate pair', () => {
    const nodes = Array.from({ length: 10 }, () => `\udd65${marks(50)}\ud834`);
    expect(hasLongMarkRun(docOf(nodes))).toBe(true);
    expect(hasLongMarkRun({ text: '\u{1F600}'.repeat(500) })).toBe(false);
  });

  it.each([
    ['Kirat Rai vowel signs', '\u{16D68}'],
    ['Kirat Rai vowel signs between Korean vowels', '\u1161\u{16D68}'],
    ['Kirat Rai vowel signs between Korean finals', '\u11A8\u{16D67}'],
  ])('sees a run of %s, also over text nodes', (_, signs) => {
    expect(hasLongMarkRun({ text: `a${signs.repeat(60)}` })).toBe(true);
    expect(hasLongMarkRun(docOf(Array.from({ length: 10 }, () => signs.repeat(10))))).toBe(true);
  });

  it('walks a very deep body without running out of stack', () => {
    const depth = 200_000;
    expect(hasLongMarkRun(JSON.parse('['.repeat(depth) + ']'.repeat(depth)))).toBe(false);
  });
});

describe('the body of a request', () => {
  const text = `a${marks(64 * 1024)}`;
  const encodings = [
    ['json', 'application/json', JSON.stringify({ text })],
    ['json', 'application/json', `{"text":"a${'\\u0301\\u0316'.repeat(32 * 1024)}"}`],
    ['form', 'application/x-www-form-urlencoded', new URLSearchParams({ text }).toString()],
  ] as const;

  it.each(encodings)('refuses a long run in %s before the schema normalizes it', (...given) => {
    const [bodyEncoding, contentType, raw] = given;
    const route = defineRoute({
      id: 'probe.text',
      method: 'POST',
      path: '/v1/probe/text',
      auth: 'public',
      action: null,
      bodyEncoding,
      body: z.object({ text: z.string().normalize('NFC').max(5000) }),
      response: z.object({}),
      summary: 'Text',
    });
    const started = performance.now();
    const read = (body: string) =>
      parseInput({
        route,
        params: {},
        search: new URLSearchParams(),
        raw: new TextEncoder().encode(body),
        contentType,
      });
    expect(() => read(raw)).toThrow('too many combining marks');
    expect(performance.now() - started).toBeLessThan(500);
    const short = bodyEncoding === 'json' ? '{"text":"e\u0301"}' : 'text=e%CC%81';
    expect(read(short).body).toEqual({ text: '\u00e9' });
  });
});
