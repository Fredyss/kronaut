import { HEADING_FONTS, type HeadingFontId, TEXT_FONTS, type TextFontId } from './fonts.ts';
import { LAYOUTS } from './layouts/index.ts';
import type { LayoutText } from './layouts/layout.ts';
import { FORMATS, type Format } from './page.ts';

export interface Named<Id extends string> {
  readonly id: Id;
  readonly name: string;
}

export interface Catalogue {
  readonly layouts: readonly {
    readonly id: string;
    readonly photo: 'none' | 'optional' | 'required';
    readonly texts: readonly LayoutText[];
  }[];
  readonly formats: readonly {
    readonly id: Format;
    readonly width: number;
    readonly height: number;
  }[];
  readonly headingFonts: readonly Named<HeadingFontId>[];
  readonly textFonts: readonly Named<TextFontId>[];
}

export const BRAND_IMAGE_CATALOGUE: Catalogue = {
  layouts: LAYOUTS.map(({ id, photo, texts }) => ({ id, photo, texts })),
  formats: (Object.keys(FORMATS) as Format[]).map((id) => ({
    id,
    width: FORMATS[id].width,
    height: FORMATS[id].height,
  })),
  headingFonts: HEADING_FONTS.map(({ id, name }) => ({ id, name })),
  textFonts: TEXT_FONTS.map(({ id, name }) => ({ id, name })),
};
