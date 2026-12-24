import { describe, expect, it } from 'vitest';
import { TEXT_FONTS } from './fonts.ts';
import { LAYOUTS } from './layouts/index.ts';
import type { Layout } from './layouts/layout.ts';
import { LayoutError, pageFor } from './page.ts';
import { contrast, paintFor } from './palette.ts';
import { textFace } from './shape.ts';
import {
  COLOURS,
  type Draft,
  FACES,
  type Faces,
  FORMAT_NAMES,
  inkBox,
  lay,
  longText,
  overlap,
  shortText,
  textsOf,
} from './testing.ts';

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

function problemOf(draft: Draft, faces: Faces) {
  try {
    expectTidy(lay(draft, faces), `${faces.name} ${draft.format} ${draft.layout.id}`);
    return null;
  } catch (error) {
    if (!(error instanceof LayoutError) || error.problem.kind !== 'text_too_long') throw error;
    return error.problem;
  }
}

function fitsOf(draft: Draft, textId: string, faces: Faces): number | null {
  const problem = problemOf(draft, faces);
  if (problem === null) return null;
  expect(problem.textId, `${faces.name} ${draft.format}`).toBe(textId);
  return problem.fits;
}

function expectLongText(draft: Draft, entry: Layout['texts'][number], faces: Faces) {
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
        const page = lay({ layout, format: 'square', texts, logo, oneLogo }, FACES[0] as Faces);
        expect(page.ops.filter((op) => op.kind === 'logo')).toHaveLength(1);
        expectTidy(page, `${layout.id} ${logo.width}`);
      }
    }
  });

  it('refuses a background no text colour of the brand can be read on', () => {
    const grey = { ...COLOURS, main: '#808080', light: '#aaaaaa', dark: '#555555' };
    const texts = textsOf(layout, (entry) => shortText(entry.id));
    const run = () => lay({ layout, format: 'square', texts, colours: grey }, FACES[0] as Faces);
    expect(run).toThrow(LayoutError);
  });

  it('names a character the font lacks', () => {
    const entry = layout.texts[0];
    if (entry === undefined) throw new Error('a layout without texts');
    const texts = { ...textsOf(layout, (each) => shortText(each.id)), [entry.id]: 'Ahoj 🎉' };
    const run = () => lay({ layout, format: 'square', texts }, FACES[0] as Faces);
    expect(run).toThrow(
      expect.objectContaining({
        problem: { kind: 'character_missing', textId: entry.id, character: '🎉' },
      }),
    );
  });
});

function cutUntilItFits(draft: Draft, faces: Faces) {
  const texts = { ...draft.texts };
  for (let round = 0; round < 12; round += 1) {
    const problem = problemOf({ ...draft, texts }, faces);
    if (problem === null) return;
    const { textId, fits } = problem;
    const given = texts[textId] ?? '';
    const label = `${faces.name} ${draft.format} ${textId}`;
    expect(fits, label).toBeGreaterThan(0);
    expect(fits, label).toBeLessThan(given.length);
    texts[textId] = given.slice(0, fits).trim();
  }
  throw new Error(`${faces.name} ${draft.format} never fits`);
}

describe('all texts long at once', () => {
  it.each(LAYOUTS.map((layout) => [layout.id, layout] as const))(
    '%s is tidy once each refused text is cut to what fits',
    { timeout: 20_000 },
    (_id, layout) => {
      const texts = textsOf(layout, (entry) => longText(entry.max));
      const square = { width: 400, height: 400 };
      for (const [index, faces] of FACES.entries()) {
        const format = FORMAT_NAMES[index % FORMAT_NAMES.length] ?? 'square';
        cutUntilItFits({ layout, format, texts }, faces);
        cutUntilItFits({ layout, format: 'landscape', texts, logo: square, oneLogo: true }, faces);
      }
    },
  );

  it('five short points stand under a title of two lines in every format', () => {
    const layout = LAYOUTS.find(({ id }) => id === 'list') as Layout;
    const points = ['Fresh coffee', 'Warm bread', 'Quiet tables', 'Good music', 'Sea view'];
    const texts = {
      title: 'Five good reasons to visit our cafe by the harbour today',
      ...Object.fromEntries(points.map((point, index) => [`point${index + 1}`, point])),
    };
    for (const format of FORMAT_NAMES) {
      for (const faces of FACES) {
        const logo = { width: 400, height: 400 };
        expect(
          problemOf({ layout, format, texts, logo, oneLogo: true }, faces),
          faces.name,
        ).toBeNull();
      }
    }
  });
});

describe('text colours', () => {
  it('reach WCAG AA on every background', () => {
    for (const background of ['main', 'accent', 'light', 'dark'] as const) {
      const page = pageFor({
        format: 'square',
        background,
        colours: COLOURS,
        faces: FACES[0] as Faces,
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
