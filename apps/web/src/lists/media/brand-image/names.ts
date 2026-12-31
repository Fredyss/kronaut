import { m as mediaText } from '../../../i18n/media.ts';
import type { ImageProblem } from '../../../records/brands/style/image-problem.ts';
import type { Background } from '../../../records/brands/style/styles.ts';
import type { Format } from './draft.ts';

type Names = Readonly<Record<string, () => string>>;

const LAYOUTS: Names = {
  headline: () => mediaText.media_brand_layout_headline(),
  photo: () => mediaText.media_brand_layout_photo(),
  quote: () => mediaText.media_brand_layout_quote(),
  event: () => mediaText.media_brand_layout_event(),
  number: () => mediaText.media_brand_layout_number(),
  list: () => mediaText.media_brand_layout_list(),
  product: () => mediaText.media_brand_layout_product(),
};

const FORMATS: Readonly<Record<Format, () => string>> = {
  square: () => mediaText.media_brand_format_square(),
  portrait: () => mediaText.media_brand_format_portrait(),
  story: () => mediaText.media_brand_format_story(),
  landscape: () => mediaText.media_brand_format_landscape(),
};

const COLOURS: Readonly<Record<Background, () => string>> = {
  main: () => mediaText.media_brand_color_main(),
  accent: () => mediaText.media_brand_color_accent(),
  light: () => mediaText.media_brand_color_light(),
  dark: () => mediaText.media_brand_color_dark(),
};

const TEXTS: Names = {
  headline: () => mediaText.media_brand_text_headline(),
  text: () => mediaText.media_brand_text_text(),
  label: () => mediaText.media_brand_text_label(),
  quote: () => mediaText.media_brand_text_quote(),
  name: () => mediaText.media_brand_text_name(),
  role: () => mediaText.media_brand_text_role(),
  date: () => mediaText.media_brand_text_date(),
  title: () => mediaText.media_brand_text_title(),
  place: () => mediaText.media_brand_text_place(),
  time: () => mediaText.media_brand_text_time(),
  number: () => mediaText.media_brand_text_number(),
  source: () => mediaText.media_brand_text_source(),
  price: () => mediaText.media_brand_text_price(),
};

const POINT = /^point(\d+)$/;

const PROBLEMS: Names = {
  text_missing: () => mediaText.media_brand_text_missing(),
  contrast_too_low: () => mediaText.media_brand_contrast(),
  photo_unknown: () => mediaText.media_brand_photo_gone(),
  photo_unreadable: () => mediaText.media_brand_photo_gone(),
  photo_damaged: () => mediaText.media_brand_photo_damaged(),
  logo_damaged: () => mediaText.media_brand_logo_damaged(),
  style_missing: () => mediaText.media_brand_style_changed(),
  layout_not_used: () => mediaText.media_brand_style_changed(),
  brand_archived: () => mediaText.media_brand_style_changed(),
};

export function layoutName(id: string): string {
  return LAYOUTS[id]?.() ?? id;
}

export function formatName(format: Format): string {
  return FORMATS[format]();
}

export function colourName(colour: Background): string {
  return COLOURS[colour]();
}

export function textName(layout: string, id: string): string {
  if (layout === 'product' && id === 'name') return mediaText.media_brand_text_product();
  const point = POINT.exec(id)?.[1];
  if (point !== undefined) return mediaText.media_brand_text_point({ number: point });
  return TEXTS[id]?.() ?? id;
}

export function problemText({ code, limit, character, refusal }: ImageProblem): string {
  if (code === 'text_too_long' && limit !== null) {
    return mediaText.media_brand_text_long({ limit });
  }
  if (code === 'character_missing' && character !== null) {
    return mediaText.media_brand_text_character({ character });
  }
  return PROBLEMS[code]?.() ?? refusal ?? mediaText.media_brand_failed();
}
