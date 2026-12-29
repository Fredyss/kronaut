import { describe, expect, it } from 'vitest';
import { bodyOf, draftFrom, sameStyle, sampleOf, wordsOf } from './draft.ts';
import { isSavable, problemsOf } from './problems.ts';
import { CATALOGUE, LOGO, STYLE } from './testing.tsx';

const saved = draftFrom(STYLE, CATALOGUE);

describe('the draft of a brand style', () => {
  it('sends back what it was read from', () => {
    const { brandId: _id, version, updatedAt: _at, backgrounds: _all, logos, ...style } = STYLE;
    expect(bodyOf(saved)).toEqual({
      ...style,
      expectedVersion: version,
      logos: { onLight: logos.onLight?.id, onDark: null },
    });
    expect(sameStyle(saved, draftFrom(STYLE, CATALOGUE))).toBe(true);
  });

  it('starts a new style at version 0 with every layout, and needs a logo', () => {
    const draft = draftFrom(undefined, CATALOGUE);
    expect(bodyOf(draft)).toMatchObject({
      expectedVersion: 0,
      layouts: ['headline', 'photo'],
      headingFont: 'geist',
      textFont: 'inter',
    });
    expect(isSavable(problemsOf(draft))).toBe(false);
    const logos = { onLight: null, onDark: LOGO };
    expect(isSavable(problemsOf({ ...draft, logos }))).toBe(true);
  });

  it('splits words at commas and lines, and drops empty and repeated ones', () => {
    expect(wordsOf(' warm,, slow evenings \n warm,\u0007')).toEqual(['warm', 'slow evenings']);
  });

  it('cleans the tone of what the server refuses, and drops empty samples', () => {
    const samples = [sampleOf('One\ntwo\tthree\ud83d'), sampleOf('  ')];
    expect(bodyOf({ ...saved, samples }).tone.samples).toEqual(['One\ntwo three']);
  });

  it.each([
    ['a colour that is no hex code', { colours: { ...saved.colours, main: '#12' } }],
    ['no layout', { layouts: new Set<string>() }],
    ['a word over 40 characters', { use: 'x'.repeat(41) }],
    ['more than 40 words', { avoid: Array.from({ length: 41 }, (_, i) => `w${i}`).join(',') }],
    ['no logo', { logos: { onLight: null, onDark: null } }],
  ])('can’t be saved with %s', (_name, change) => {
    expect(isSavable(problemsOf(saved))).toBe(true);
    expect(isSavable(problemsOf({ ...saved, ...change }))).toBe(false);
  });
});
