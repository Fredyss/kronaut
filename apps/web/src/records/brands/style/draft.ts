import type { BrandsStyleSaveData } from '@kronaut/sdk';
import { hashKey } from '@tanstack/react-query';
import {
  BACKGROUNDS,
  type Background,
  type BrandStyle,
  type Catalogue,
  type Logo,
} from './styles.ts';

export const DESCRIPTION_MAX = 1000;
export const WORD_MAX = 40;
export const WORDS_MAX = 40;
export const SAMPLE_MAX = 800;
export const SAMPLES_MAX = 5;

export type StyleBody = BrandsStyleSaveData['body'];
export type LogoPlace = 'onLight' | 'onDark';

export interface Sample {
  readonly id: string;
  readonly text: string;
}

export interface StyleDraft {
  readonly version: number;
  readonly colours: Readonly<Record<Background, string>>;
  readonly headingFont: string;
  readonly textFont: string;
  readonly logos: Readonly<Record<LogoPlace, Logo | null>>;
  readonly layouts: ReadonlySet<string>;
  readonly description: string;
  readonly use: string;
  readonly avoid: string;
  readonly samples: readonly Sample[];
}

export interface StyleProblems {
  readonly logo: boolean;
  readonly colours: ReadonlySet<Background>;
  readonly layouts: boolean;
  readonly use: boolean;
  readonly avoid: boolean;
}

const HEX = /^#[0-9a-f]{6}$/i;
const CONTROL_BUT_NEWLINE = /(?!\n)[\p{Cc}\p{Cs}]/gu;
const START_COLOURS = { main: '#111111', accent: '#2F5BFF', light: '#FFFFFF', dark: '#111111' };

const inCapitals = (colours: BrandStyle['colours']) => ({
  main: colours.main.toUpperCase(),
  accent: colours.accent.toUpperCase(),
  light: colours.light.toUpperCase(),
  dark: colours.dark.toUpperCase(),
});

export function sampleOf(text: string): Sample {
  return { id: crypto.randomUUID(), text };
}

export function draftFrom(style: BrandStyle | undefined, catalogue: Catalogue): StyleDraft {
  if (style === undefined) {
    return {
      version: 0,
      colours: START_COLOURS,
      headingFont: catalogue.headingFonts[0]?.id ?? '',
      textFont: catalogue.textFonts[0]?.id ?? '',
      logos: { onLight: null, onDark: null },
      layouts: new Set(catalogue.layouts.map((layout) => layout.id)),
      description: '',
      use: '',
      avoid: '',
      samples: [],
    };
  }
  const { version, colours, headingFont, textFont, logos, layouts, tone } = style;
  return {
    version,
    colours: inCapitals(colours),
    headingFont,
    textFont,
    logos,
    layouts: new Set(layouts),
    description: tone.description,
    use: tone.use.join(', '),
    avoid: tone.avoid.join(', '),
    samples: tone.samples.map(sampleOf),
  };
}

function cleaned(text: string): string {
  return text.normalize('NFC').replace(CONTROL_BUT_NEWLINE, ' ').trim();
}

export function wordsOf(text: string): string[] {
  const words = text.split(/[,\n]/).map(cleaned);
  return [...new Set(words.filter((word) => word !== ''))];
}

function samplesOf({ samples }: StyleDraft): string[] {
  const texts = samples.map((sample) => cleaned(sample.text));
  return [...new Set(texts.filter((text) => text !== ''))];
}

function wordsProblem(text: string): boolean {
  const words = wordsOf(text);
  return words.length > WORDS_MAX || words.some((word) => word.length > WORD_MAX);
}

export function problemsOf(draft: StyleDraft): StyleProblems {
  return {
    logo: draft.logos.onLight === null && draft.logos.onDark === null,
    colours: new Set(BACKGROUNDS.filter((name) => !HEX.test(draft.colours[name]))),
    layouts: draft.layouts.size === 0,
    use: wordsProblem(draft.use),
    avoid: wordsProblem(draft.avoid),
  };
}

export function isSavable({ logo, colours, layouts, use, avoid }: StyleProblems): boolean {
  return colours.size === 0 && !(logo || layouts || use || avoid);
}

export function lookOf({ colours, headingFont, textFont, logos }: StyleDraft) {
  return {
    colours: inCapitals(colours),
    headingFont: headingFont as StyleBody['headingFont'],
    textFont: textFont as StyleBody['textFont'],
    logos: { onLight: logos.onLight?.id ?? null, onDark: logos.onDark?.id ?? null },
  };
}

export function bodyOf(draft: StyleDraft): StyleBody {
  return {
    ...lookOf(draft),
    expectedVersion: draft.version,
    layouts: [...draft.layouts].sort() as StyleBody['layouts'],
    tone: {
      description: cleaned(draft.description),
      use: wordsOf(draft.use),
      avoid: wordsOf(draft.avoid),
      samples: samplesOf(draft),
    },
  };
}

export function sameContent(one: StyleBody, other: StyleBody): boolean {
  return hashKey([{ ...one, expectedVersion: 0 }]) === hashKey([{ ...other, expectedVersion: 0 }]);
}

export function sameStyle(one: StyleDraft, other: StyleDraft): boolean {
  return hashKey([bodyOf(one)]) === hashKey([bodyOf(other)]);
}
