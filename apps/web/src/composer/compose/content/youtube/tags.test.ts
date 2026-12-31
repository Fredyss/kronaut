import { describe, expect, it } from 'vitest';
import { finishedTags, invalidTags, parseTags, tagsLength } from './tags.ts';

describe('YouTube tags', () => {
  it('reads tags between commas, without blanks and repeats', () => {
    expect(parseTags(' surf, cold  water,, surf ,')).toEqual(['surf', 'cold water']);
    expect(parseTags('')).toEqual([]);
  });

  it('counts separators and the quotation marks around a tag with a space', () => {
    expect(tagsLength([])).toBe(0);
    expect(tagsLength(['surf', 'ice'])).toBe(8);
    expect(tagsLength(['Foo Baz'])).toBe(9);
  });

  it('allows 500 characters and refuses 501', () => {
    const tags = ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)];
    expect(invalidTags([...tags, 'e'.repeat(96)])).toBe(false);
    expect(invalidTags([...tags, 'e'.repeat(97)])).toBe(true);
  });

  it('refuses what YouTube drops or what the server refuses', () => {
    expect(invalidTags(['海'])).toBe(false);
    for (const tag of ['é', 'a'.repeat(101), `${'a'.repeat(99)}🌊`, '<surf>']) {
      expect(invalidTags([tag])).toBe(true);
    }
    expect(invalidTags([`${'a'.repeat(98)}🌊`])).toBe(false);
  });

  it('leaves out a last tag that has only its first letter so far', () => {
    expect(finishedTags('surf, c')).toEqual(['surf']);
    expect(finishedTags('surf, c,')).toEqual(['surf', 'c']);
    expect(finishedTags('c, su')).toEqual(['c', 'su']);
  });
});
