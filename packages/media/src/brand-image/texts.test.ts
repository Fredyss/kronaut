import { describe, expect, it } from 'vitest';
import { headline } from './layouts/headline.ts';
import { plainTexts } from './texts.ts';

const problemOf = (texts: Record<string, string>) => {
  try {
    plainTexts(headline, texts);
  } catch (error) {
    return (error as { problem: unknown }).problem;
  }
  return null;
};

describe('plainTexts', () => {
  it('makes one composed line of each text and drops empty ones', () => {
    const texts = plainTexts(headline, {
      headline: ' Ťaz\u030Cky\u0301 \n\t den\u030C ',
      text: ' ',
    });
    expect(texts).toEqual({ headline: 'Ťažký deň' });
  });

  it('drops characters that draw nothing', () => {
    expect(problemOf({ headline: '\u200b\u00ad\u202e\u0000\ue0ff' })).toEqual({
      kind: 'text_missing',
      textId: 'headline',
    });
    expect(plainTexts(headline, { headline: 'No\u200bt\u0000e' })).toEqual({ headline: 'Note' });
    expect(plainTexts(headline, { headline: 'No\ufefft\ufeffe' })).toEqual({ headline: 'Note' });
  });

  it('reads a next-line character as a space', () => {
    expect(plainTexts(headline, { headline: 'One\u0085two' })).toEqual({ headline: 'One two' });
  });

  it('names a text that is missing, too long or not in the layout', () => {
    expect(problemOf({ headline: ' ' })).toEqual({ kind: 'text_missing', textId: 'headline' });
    expect(problemOf({ headline: 'x'.repeat(121) })).toEqual({
      kind: 'text_too_long',
      textId: 'headline',
      fits: 120,
    });
    expect(problemOf({ headline: 'x', __proto: 'y' })).toEqual({
      kind: 'text_unknown',
      textId: '__proto',
    });
  });
});
