import type { ShapedLine, Typeface } from './shape.ts';

export interface FitRequest {
  readonly text: string;
  readonly face: Typeface;
  readonly sizes: readonly number[];
  readonly width: number;
  readonly height: number;
}

export interface TextBlock {
  readonly face: Typeface;
  readonly size: number;
  readonly lines: readonly ShapedLine[];
  readonly step: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
  readonly texts: readonly string[];
}

const COLLISION_GAP = 0.05;
const SMALLEST_SHARE = 0.55;
const SHORT_TEXT = 42;
const BREAK_COST = { short: 0.3, long: 0.15 };
const COUNTED_BREAKS = 2;
const GOOD_BREAK = /[.,!?:;…–—]$/u;
const LONE_LETTER = /^\p{L}$/u;

function chunks(paragraph: string): string[] {
  const out: string[] = [];
  let held = '';
  for (const word of paragraph.split(' ')) {
    if (word === '') continue;
    const joined = held === '' ? word : `${held} ${word}`;
    if (LONE_LETTER.test(word)) held = joined;
    else {
      out.push(joined);
      held = '';
    }
  }
  if (held !== '') out.push(held);
  return out;
}

function widthOf(face: Typeface, text: string): number {
  const line = face.shape(text);
  return line.right - line.left;
}

function wrap(face: Typeface, words: readonly string[], limit: number): string[] | null {
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (widthOf(face, word) > limit) return null;
    const next = line === '' ? word : `${line} ${word}`;
    if (line !== '' && widthOf(face, next) > limit) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line !== '') lines.push(line);
  return lines;
}

function balance(face: Typeface, words: readonly string[], limit: number): string[] | null {
  const loose = wrap(face, words, limit);
  if (loose === null || loose.length < 2) return loose;
  let best = loose;
  let low = limit / 2;
  let high = limit;
  for (let round = 0; round < 7; round += 1) {
    const middle = (low + high) / 2;
    const tried = wrap(face, words, middle);
    if (tried !== null && tried.length === loose.length) {
      best = tried;
      high = middle;
    } else low = middle;
  }
  return best;
}

function lineStep(face: Typeface, lines: readonly ShapedLine[]): number {
  let step = face.leading;
  for (const [index, line] of lines.entries()) {
    const above = lines[index - 1];
    if (above !== undefined) step = Math.max(step, above.bottom + line.top + COLLISION_GAP);
  }
  return step;
}

export function setBlock(face: Typeface, size: number, texts: readonly string[]): TextBlock {
  const lines = texts.map((text) => face.shape(text));
  const step = lineStep(face, lines) * size;
  const top = Math.max(face.capHeight, lines[0]?.top ?? 0) * size;
  const bottom = Math.max(0, lines.at(-1)?.bottom ?? 0) * size;
  return {
    face,
    size,
    texts,
    lines,
    step,
    width: Math.max(0, ...lines.map((line) => line.right - line.left)) * size,
    top,
    bottom,
    height: top + step * (lines.length - 1) + bottom,
  };
}

function tryFit(request: FitRequest, size: number): TextBlock | null {
  const texts: string[] = [];
  for (const paragraph of request.text.split('\n')) {
    const lines = balance(request.face, chunks(paragraph), request.width / size);
    if (lines === null) return null;
    texts.push(...lines);
  }
  const block = setBlock(request.face, size, texts);
  return block.height <= request.height ? block : null;
}

function score(block: TextBlock, largest: number): number {
  const awkward = block.texts.slice(0, -1).filter((line) => !GOOD_BREAK.test(line)).length;
  const cost = block.texts.join(' ').length > SHORT_TEXT ? BREAK_COST.long : BREAK_COST.short;
  return block.size / largest - cost * Math.min(awkward, COUNTED_BREAKS);
}

export function fitText(request: FitRequest): TextBlock | null {
  const fitting = request.sizes
    .map((size) => tryFit(request, size))
    .filter((block) => block !== null);
  const largest = fitting[0]?.size;
  if (largest === undefined) return null;
  return fitting
    .filter((block) => block.size >= largest * SMALLEST_SHARE)
    .reduce((best, next) => (score(next, largest) > score(best, largest) ? next : best));
}

const LETTERS = new Intl.Segmenter('en', { granularity: 'grapheme' });

// Cut between whole letters only: opentype.js can throw on a letter that lost some of its accents.
export function charactersThatFit(request: FitRequest): number {
  const smallest = request.sizes.at(-1);
  if (smallest === undefined) return 0;
  const letters = [...LETTERS.segment(request.text)].map(({ segment }) => segment);
  const upTo = (count: number) => letters.slice(0, count).join('');
  let low = 0;
  let high = letters.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    const text = upTo(middle).trim();
    if (text === '' || tryFit({ ...request, text }, smallest) !== null) low = middle;
    else high = middle - 1;
  }
  return [...upTo(low)].length;
}
