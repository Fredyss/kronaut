import { type StyleDraft, wordsOf } from './draft.ts';
import { BACKGROUNDS, type Background } from './styles.ts';

const HEX = /^#[0-9a-f]{6}$/i;

export const DESCRIPTION_MAX = 1000;
export const WORD_MAX = 40;
export const WORDS_MAX = 40;
export const SAMPLE_MAX = 800;
export const SAMPLES_MAX = 5;

export interface StyleProblems {
  readonly logo: boolean;
  readonly colours: ReadonlySet<Background>;
  readonly layouts: boolean;
  readonly use: boolean;
  readonly avoid: boolean;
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
