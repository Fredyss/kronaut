import type { BrandsStyleSaveData } from '@kronaut/sdk';
import { hashKey } from '@tanstack/react-query';
import type { Background, BrandStyle, Catalogue, Logo } from './styles.ts';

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
