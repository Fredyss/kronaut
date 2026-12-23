import { describe, expect, it } from 'vitest';
import { HEADING_FONTS, TEXT_FONTS } from './fonts.ts';
import { LAYOUTS } from './layouts/index.ts';
import type { Layout } from './layouts/layout.ts';
import { type Box, FORMATS, type Format, LayoutError, type Op, pageFor } from './page.ts';
import { type Background, type BrandColours, contrast, paintFor } from './palette.ts';
import { headingFace, textFace } from './shape.ts';

const COLOURS: BrandColours = {
  main: '#1743ff',
  accent: '#ffd60a',
  light: '#ffffff',
  dark: '#0a0f24',
};
const FORMAT_NAMES = Object.keys(FORMATS) as Format[];
const TEXT = TEXT_FONTS.map((font) => ({
  text: textFace(font.regular),
  strong: textFace(font.strong),
}));
const FACES = HEADING_FONTS.map((font, index) => ({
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

function shortText(textId: string): string {
  return SHORT[textId] ?? 'Ťažký deň';
}

function longText(max: number): string {
  return ACCENTED.repeat(5).slice(0, max).trim();
}

interface Draft {
  readonly layout: Layout;
  readonly format: Format;
  readonly texts: Readonly<Record<string, string>>;
  readonly background?: Background;
  readonly colours?: BrandColours;
  readonly logo?: { readonly width: number; readonly height: number };
  readonly oneLogo?: boolean;
}

function lay(draft: Draft, faces: (typeof FACES)[number]) {
  const logo = draft.logo ?? { width: 900, height: 200 };
  const page = pageFor({
    format: draft.format,
    background: draft.background ?? 'main',
    colours: draft.colours ?? COLOURS,
    faces,
    logos: draft.oneLogo === true ? { onLight: logo } : { onLight: logo, onDark: logo },
    texts: draft.texts,
    hasPhoto: draft.layout.photo !== 'none',
    sample: null,
  });
  draft.layout.draw(page);
  return page;
}

function inkBox(op: Op): Box | null {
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

function overlap(a: Box, b: Box): boolean {
  return (
    a.x + a.width > b.x + 1 &&
    b.x + b.width > a.x + 1 &&
    a.y + a.height > b.y + 1 &&
    b.y + b.height > a.y + 1
  );
}

function expectTidy(page: ReturnType<typeof lay>, label: string) {
  const boxes = page.ops.flatMap((op) => inkBox(op) ?? []);
  const slack = page.margin - page.px(36) + 1;
  const { safe } = page;
  for (const [index, box] of boxes.entries()) {
    expect(box.x, label).toBeGreaterThanOrEqual(safe.x - slack);
    expect(box.y, label).toBeGreaterThanOrEqual(safe.y - slack);
    expect(box.x + box.width, label).toBeLessThanOrEqual(safe.x + safe.width + slack);
    expect(box.y + box.height, label).toBeLessThanOrEqual(safe.y + safe.height + slack);
    for (const other of boxes.slice(index + 1)) {
      expect(overlap(box, other), `${label}: ${JSON.stringify([box, other])}`).toBe(false);
    }
  }
}

function textsOf(layout: Layout, write: (entry: Layout['texts'][number]) => string) {
  return Object.fromEntries(layout.texts.map((entry) => [entry.id, write(entry)]));
}

function fitsOf(draft: Draft, textId: string, faces: (typeof FACES)[number]): number | null {
  try {
    expectTidy(lay(draft, faces), `${faces.name} ${draft.format} ${textId}`);
    return null;
  } catch (error) {
    if (!(error instanceof LayoutError)) throw error;
    const { problem } = error;
    if (problem.kind !== 'text_too_long' || problem.textId !== textId) throw error;
    return problem.fits;
  }
}

function expectLongText(
  draft: Draft,
  entry: Layout['texts'][number],
  faces: (typeof FACES)[number],
) {
  const long = longText(entry.max);
  const fits = fitsOf({ ...draft, texts: { ...draft.texts, [entry.id]: long } }, entry.id, faces);
  if (fits === null) return;
  expect(fits, `${faces.name} ${draft.format} ${entry.id}`).toBeGreaterThan(0);
  expect(fits).toBeLessThan(long.length);
  const shorter = { ...draft.texts, [entry.id]: long.slice(0, fits).trim() };
  expect(fitsOf({ ...draft, texts: shorter }, entry.id, faces)).toBeNull();
}

describe.each(LAYOUTS.map((layout) => [layout.id, layout] as const))('layout %s', (_id, layout) => {
  it.each(FORMAT_NAMES)('keeps short texts and the logo apart and inside the %s page', (format) => {
    const texts = textsOf(layout, (entry) => shortText(entry.id));
    for (const faces of FACES) {
      expectTidy(lay({ layout, format, texts }, faces), `${faces.name} ${format}`);
    }
  });

  it.each(FORMAT_NAMES)('sets a long text on the %s page or says how much fits', (format) => {
    for (const entry of layout.texts) {
      const short = textsOf(layout, (each) => shortText(each.id));
      for (const faces of FACES) expectLongText({ layout, format, texts: short }, entry, faces);
    }
  });

  it('draws the logo once, also when only the other version exists', () => {
    const texts = textsOf(layout, (entry) => shortText(entry.id));
    for (const oneLogo of [false, true]) {
      for (const logo of [
        { width: 1200, height: 60 },
        { width: 200, height: 1200 },
      ]) {
        const page = lay(
          { layout, format: 'square', texts, logo, oneLogo },
          FACES[0] as (typeof FACES)[number],
        );
        expect(page.ops.filter((op) => op.kind === 'logo')).toHaveLength(1);
        expectTidy(page, `${layout.id} ${logo.width}`);
      }
    }
  });

  it('refuses a background no text colour of the brand can be read on', () => {
    const grey = { ...COLOURS, main: '#808080', light: '#aaaaaa', dark: '#555555' };
    const texts = textsOf(layout, (entry) => shortText(entry.id));
    const run = () =>
      lay({ layout, format: 'square', texts, colours: grey }, FACES[0] as (typeof FACES)[number]);
    expect(run).toThrow(LayoutError);
  });

  it('names a character the font lacks', () => {
    const entry = layout.texts[0];
    if (entry === undefined) throw new Error('a layout without texts');
    const texts = { ...textsOf(layout, (each) => shortText(each.id)), [entry.id]: 'Ahoj 🎉' };
    const run = () => lay({ layout, format: 'square', texts }, FACES[0] as (typeof FACES)[number]);
    expect(run).toThrow(
      expect.objectContaining({
        problem: { kind: 'character_missing', textId: entry.id, character: '🎉' },
      }),
    );
  });
});

describe('text colours', () => {
  it('reach WCAG AA on every background', () => {
    for (const background of ['main', 'accent', 'light', 'dark'] as const) {
      const page = pageFor({
        format: 'square',
        background,
        colours: COLOURS,
        faces: FACES[0] as (typeof FACES)[number],
        logos: {},
        texts: {},
        hasPhoto: false,
        sample: null,
      });
      expect(contrast(page.paint.background, page.paint.ink)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('combining accents', () => {
  it('that a font cannot draw are named instead of failing', () => {
    const font = TEXT_FONTS.find(
      ({ id }) => id === 'source-serif-4',
    ) as (typeof TEXT_FONTS)[number];
    expect(textFace(font.regular).undrawable('ab b\u0300')).toBe('\u0300');
  });
});

describe('the logo', () => {
  it.each([
    ['#ff4b1f', true],
    ['#1d3b8b', false],
  ])('goes with the text on %s', (main, isLight) => {
    const paint = paintFor({ main, accent: '#d7ff3e', light: '#f7f5f0', dark: '#101010' }, 'main');
    expect(paint).toMatchObject({ isLight, ink: isLight ? '#101010' : '#f7f5f0' });
  });
});

describe('fonts', () => {
  it('hold every letter of English, Slovak and Czech', () => {
    const letters = 'abcdefghijklmnopqrstuvwxyzáäčďéěíĺľňóôŕřšťúůýž';
    const signs = '0123456789.,:;!?-–—…„“”‚‘’\'"()/%&+*@#€$°×\u00a0';
    for (const face of FACES.flatMap((each) => [each.heading, each.text, each.strong])) {
      for (const char of letters + letters.toUpperCase() + signs) {
        expect(face.undrawable(char)).toBeNull();
      }
    }
  });
});
