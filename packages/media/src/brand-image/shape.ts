import { readFileSync } from 'node:fs';
import { type Font, parse } from 'opentype.js/dist/opentype.mjs';
import type { HeadingFont } from './fonts.ts';

export interface PlacedGlyph {
  readonly path: string;
  readonly x: number;
}

export interface ShapedLine {
  readonly glyphs: readonly PlacedGlyph[];
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface Typeface {
  readonly leading: number;
  readonly unitsPerEm: number;
  readonly capHeight: number;
  readonly capitals: boolean;
  undrawable(text: string): string | null;
  shape(text: string): ShapedLine;
}

const FONT_DIR = new URL('../../fonts/', import.meta.url);
const TEXT_LEADING = 1.3;
const TEXT_TRACKING = -0.012;
const EMPTY: ShapedLine = { glyphs: [], left: 0, right: 0, top: 0, bottom: 0 };

interface Setting {
  readonly leading: number;
  readonly tracking: number;
  readonly capitals: boolean;
}

const isGap = (glyph: ReturnType<Font['stringToGlyphs']>[number]) => glyph.unicode === 32;

function shapeLine(font: Font, text: string, tracking: number): ShapedLine {
  const em = font.unitsPerEm;
  const placed: PlacedGlyph[] = [];
  const ink = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
  let pen = 0;
  let previous: ReturnType<Font['stringToGlyphs']>[number] | null = null;
  for (const glyph of font.stringToGlyphs(text)) {
    if (previous !== null)
      pen +=
        font.getKerningValue(previous, glyph) +
        tracking * em * (isGap(previous) || isGap(glyph) ? 0.2 : 1);
    const box = glyph.getBoundingBox();
    if (box.x2 > box.x1) {
      ink.left = Math.min(ink.left, pen + box.x1);
      ink.right = Math.max(ink.right, pen + box.x2);
      ink.top = Math.max(ink.top, box.y2);
      ink.bottom = Math.min(ink.bottom, box.y1);
      const path = glyph.path.toPathData({ flipY: false, decimalPlaces: 2 });
      placed.push({ path, x: pen / em });
    }
    pen += glyph.advanceWidth;
    previous = glyph;
  }
  if (placed.length === 0) return EMPTY;
  return {
    glyphs: placed,
    left: ink.left / em,
    right: ink.right / em,
    top: ink.top / em,
    bottom: -ink.bottom / em,
  };
}

// opentype.js can't follow every rule for combining accents and throws; the character that breaks a line counts as missing.
function breakingCharacter(font: Font, text: string): string | null {
  const characters = [...text];
  const breaks = (length: number) => {
    try {
      shapeLine(font, characters.slice(0, length).join(''), 0);
      return false;
    } catch {
      return true;
    }
  };
  if (!breaks(characters.length)) return null;
  return characters.find((_, index) => breaks(index + 1)) ?? null;
}

function load(file: string, { leading, tracking, capitals }: Setting): Typeface {
  const font = parse(new Uint8Array(readFileSync(new URL(file, FONT_DIR))).buffer);
  const lines = new Map<string, ShapedLine>();
  return {
    leading,
    capitals,
    unitsPerEm: font.unitsPerEm,
    capHeight: shapeLine(font, 'H', 0).top,
    undrawable(text) {
      const cased = (value: string) => (capitals ? value.toUpperCase() : value);
      const lacks = (char: string) =>
        char !== ' ' && [...cased(char)].some((c) => font.charToGlyphIndex(c) === 0);
      return [...text].find(lacks) ?? breakingCharacter(font, cased(text));
    },
    shape(text) {
      const cached = lines.get(text);
      if (cached !== undefined) return cached;
      const line = shapeLine(font, capitals ? text.toUpperCase() : text, tracking);
      lines.set(text, line);
      return line;
    },
  };
}

export function headingFace(font: HeadingFont): Typeface {
  return load(font.file, font);
}

export function textFace(file: string): Typeface {
  return load(file, { leading: TEXT_LEADING, tracking: TEXT_TRACKING, capitals: false });
}
