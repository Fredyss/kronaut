declare module 'opentype.js/dist/opentype.mjs' {
  export interface GlyphBox {
    readonly x1: number;
    readonly y1: number;
    readonly x2: number;
    readonly y2: number;
  }

  export interface Glyph {
    readonly index: number;
    readonly unicode: number | undefined;
    readonly advanceWidth: number;
    readonly path: { toPathData(options: { flipY: boolean; decimalPlaces: number }): string };
    getBoundingBox(): GlyphBox;
  }

  export interface Font {
    readonly unitsPerEm: number;
    charToGlyphIndex(char: string): number;
    stringToGlyphs(text: string): Glyph[];
    getKerningValue(left: Glyph, right: Glyph): number;
  }

  export function parse(buffer: ArrayBuffer): Font;
}
