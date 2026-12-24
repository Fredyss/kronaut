import { charactersThatFit, type FitRequest, fitText, type TextBlock } from './fit.ts';
import { type PhotoSample, type Veil, veilFor } from './over-photo.ts';
import { type Background, type BrandColours, type Paint, paintFor } from './palette.ts';
import type { Typeface } from './shape.ts';

export const FORMATS = {
  square: { width: 1080, height: 1080, scale: 1, top: 0, bottom: 0 },
  portrait: { width: 1080, height: 1350, scale: 1.08, top: 0, bottom: 0 },
  story: { width: 1080, height: 1920, scale: 1.18, top: 170, bottom: 230 },
  landscape: { width: 1600, height: 900, scale: 1, top: 0, bottom: 0 },
} as const;

export type Format = keyof typeof FORMATS;
export type LogoSide = 'onLight' | 'onDark';

export type Crop = 'subject' | 'centre';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LogoSize {
  readonly width: number;
  readonly height: number;
}

export type Op =
  | ({ readonly kind: 'rect'; readonly fill: string } & Box)
  | ({
      readonly kind: 'veil';
      readonly from: 'top' | 'bottom';
      readonly solid: number;
      readonly fill: string;
      readonly opacity: number;
      readonly edge: number;
    } & Box)
  | {
      readonly kind: 'text';
      readonly block: TextBlock;
      readonly x: number;
      readonly y: number;
      readonly align: 'left' | 'right';
      readonly fill: string;
    }
  | ({ readonly kind: 'photo'; readonly round: boolean; readonly crop: Crop } & Box)
  | ({ readonly kind: 'logo'; readonly side: LogoSide } & Box);

export type LayoutProblem =
  | { readonly kind: 'text_too_long'; readonly textId: string; readonly fits: number }
  | { readonly kind: 'text_missing'; readonly textId: string }
  | { readonly kind: 'text_unknown'; readonly textId: string }
  | { readonly kind: 'character_missing'; readonly textId: string; readonly character: string }
  | { readonly kind: 'contrast_too_low'; readonly background: Background };

export class LayoutError extends Error {
  readonly problem: LayoutProblem;

  constructor(problem: LayoutProblem) {
    super(problem.kind);
    this.name = 'LayoutError';
    this.problem = problem;
  }
}

export interface PageInput {
  readonly format: Format;
  readonly background: Background;
  readonly colours: BrandColours;
  readonly faces: {
    readonly heading: Typeface;
    readonly text: Typeface;
    readonly strong: Typeface;
  };
  readonly logos: Partial<Record<LogoSide, LogoSize>>;
  readonly texts: Readonly<Record<string, string>>;
  readonly hasPhoto: boolean;
  readonly sample: PhotoSample | null;
}

type SetText = Omit<FitRequest, 'text'>;

const MARGIN = 60;
const FILL_STEP = 0.96;
const EDGE_GAIN = 0.7;
const VEIL_REACH = 2.2;

export interface PhotoLook {
  readonly round?: boolean;
  readonly crop?: Crop;
}

function invert({ background, ink, mark, isLight }: Paint): Paint {
  return { background: ink, ink: background, mark, isLight: !isLight };
}

function paintOn({ colours, background }: PageInput): Paint {
  const paint = paintFor(colours, background);
  if (paint === null) throw new LayoutError({ kind: 'contrast_too_low', background });
  return paint;
}

function fillSteps(largest: number, smallest: number): number[] {
  const sizes: number[] = [];
  for (let size = largest; size > smallest; size *= FILL_STEP) sizes.push(Math.round(size));
  return [...sizes, Math.round(smallest)];
}

function textsOf(texts: PageInput['texts']) {
  function optional(textId: string, set: SetText): TextBlock | null {
    const text = texts[textId];
    if (text === undefined) return null;
    const character = set.face.undrawable(text);
    if (character !== null) {
      throw new LayoutError({ kind: 'character_missing', textId, character });
    }
    const block = fitText({ ...set, text });
    if (block !== null) return block;
    const fits = charactersThatFit({ ...set, text });
    throw new LayoutError({ kind: 'text_too_long', textId, fits });
  }

  function required(textId: string, set: SetText): TextBlock {
    const block = optional(textId, set);
    if (block === null) throw new LayoutError({ kind: 'text_missing', textId });
    return block;
  }
  return { optional, required };
}

export function pageFor(input: PageInput) {
  const size = FORMATS[input.format];
  const ops: Op[] = [];
  const margin = Math.round(MARGIN * size.scale);
  const safe: Box = {
    x: margin,
    y: margin + size.top,
    width: size.width - 2 * margin,
    height: size.height - 2 * margin - size.top - size.bottom,
  };

  const current = paintOn(input);

  const { optional, required } = textsOf(input.texts);

  return {
    ...input,
    ops,
    margin,
    safe,
    width: size.width,
    height: size.height,
    wide: size.width > size.height,
    paint: current,
    turned: invert(current),
    px: (value: number) => Math.round(value * size.scale),
    steps: (...sizes: number[]) => sizes.map((value) => Math.round(value * size.scale)),
    // Close steps, for a word that should fill the width.
    fill: (largest: number, smallest: number) =>
      fillSteps(largest * size.scale, smallest * size.scale),
    optional,
    required,
    rect: (box: Box, fill: string) => ops.push({ kind: 'rect', ...box, fill }),
    photo: (box: Box, { round = false, crop = 'subject' }: PhotoLook = {}) =>
      ops.push({ kind: 'photo', ...box, round, crop }),
    text: (
      block: TextBlock,
      at: { readonly x: number; readonly y: number; readonly fill: string },
      align: 'left' | 'right' = 'left',
    ) => ops.push({ kind: 'text', block, ...at, align }),
  };
}

export type Page = ReturnType<typeof pageFor>;

export interface VeilPlace {
  readonly from: 'top' | 'bottom';
  readonly solid: number;
  readonly clear: number;
}

// The text keeps its contrast on any photo: the veil gets as strong as the pixels behind the text need,
// and stays out of the text on the opposite side, which was measured without it.
export function overPhoto(
  page: Page,
  { from, solid, clear }: VeilPlace,
  behind: readonly Box[],
): Paint {
  const { paint, opacity }: Veil =
    page.sample === null
      ? { paint: page.paint, opacity: 0.6 }
      : veilFor(page.sample, behind, page.paint, page.turned);
  if (opacity === 0) return paint;
  const height = Math.floor(Math.min(page.height - clear, solid * VEIL_REACH));
  page.ops.push({
    kind: 'veil',
    x: 0,
    y: from === 'top' ? 0 : page.height - height,
    width: page.width,
    height,
    from,
    solid,
    fill: paint.background,
    opacity,
    edge: opacity + (1 - opacity) * EDGE_GAIN,
  });
  return paint;
}
