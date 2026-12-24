import { HEADING_FONTS, TEXT_FONTS } from './fonts.ts';
import type { Layout } from './layouts/layout.ts';
import type { PhotoSample } from './over-photo.ts';
import { type Box, FORMATS, type Format, type Op, pageFor } from './page.ts';
import type { Background, BrandColours } from './palette.ts';
import { headingFace, textFace } from './shape.ts';

export const COLOURS: BrandColours = {
  main: '#1743ff',
  accent: '#ffd60a',
  light: '#ffffff',
  dark: '#0a0f24',
};
export const FORMAT_NAMES = Object.keys(FORMATS) as Format[];
const TEXT = TEXT_FONTS.map((font) => ({
  text: textFace(font.regular),
  strong: textFace(font.strong),
}));
export const FACES = HEADING_FONTS.map((font, index) => ({
  name: font.name,
  heading: headingFace(font),
  ...(TEXT[index % TEXT.length] as (typeof TEXT)[number]),
}));

const SHORT: Readonly<Record<string, string>> = {
  date: '9. 1.',
  number: '48 h',
  price: '89 €',
};
const ACCENTED = 'Šesť žltých kôz, ďalší ťažký deň v Ľubľane příliš žluťoučký kůň ';

export type Faces = (typeof FACES)[number];

export function shortText(textId: string): string {
  return SHORT[textId] ?? 'Ťažký deň';
}

export function longText(max: number): string {
  return ACCENTED.repeat(5).slice(0, max).trim();
}

export interface Draft {
  readonly layout: Layout;
  readonly format: Format;
  readonly texts: Readonly<Record<string, string>>;
  readonly background?: Background;
  readonly colours?: BrandColours;
  readonly logo?: { readonly width: number; readonly height: number };
  readonly oneLogo?: boolean;
  readonly sample?: PhotoSample;
}

export function lay(draft: Draft, faces: Faces) {
  const logo = draft.logo ?? { width: 900, height: 200 };
  const page = pageFor({
    format: draft.format,
    background: draft.background ?? 'main',
    colours: draft.colours ?? COLOURS,
    faces,
    logos: draft.oneLogo === true ? { onLight: logo } : { onLight: logo, onDark: logo },
    texts: draft.texts,
    hasPhoto: draft.layout.photo !== 'none',
    sample: draft.sample ?? null,
  });
  draft.layout.draw(page);
  return page;
}

export function inkBox(op: Op): Box | null {
  if (op.kind === 'logo') return op;
  if (op.kind !== 'text') return null;
  const { block } = op;
  const first = Math.max(...block.lines.slice(0, 1).map((line) => line.top)) * block.size;
  const y = op.y + block.top - first;
  const baseline = op.y + block.top + block.step * (block.lines.length - 1);
  const bottom = baseline + (block.lines.at(-1)?.bottom ?? 0) * block.size;
  return {
    x: op.align === 'right' ? op.x - block.width : op.x,
    y,
    width: block.width,
    height: bottom - y,
  };
}

export function overlap(a: Box, b: Box): boolean {
  return (
    a.x + a.width > b.x + 1 &&
    b.x + b.width > a.x + 1 &&
    a.y + a.height > b.y + 1 &&
    b.y + b.height > a.y + 1
  );
}

export function textsOf(layout: Layout, write: (entry: Layout['texts'][number]) => string) {
  return Object.fromEntries(layout.texts.map((entry) => [entry.id, write(entry)]));
}
