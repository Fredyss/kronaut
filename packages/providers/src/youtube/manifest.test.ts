import { describe, expect, it } from 'vitest';
import { youtubeManifest } from './manifest.ts';

const parse = (tags: unknown) => youtubeManifest.settings.safeParse({ title: 'Surf', tags });

describe('youtube tags', () => {
  it('keeps their order and normalizes each one', () => {
    const { data } = parse([' cold\u00a0 water ', 'Cafe\u0301', '海']);
    expect(data?.tags).toEqual(['cold water', 'Café', '海']);
  });

  it('leaves settings without tags as they were, so stored approvals keep counting', () => {
    expect(youtubeManifest.settings.parse({ title: 'Surf' })).toEqual({
      title: 'Surf',
      privacy: 'public',
    });
  });

  it('counts a separator between tags', () => {
    const tags = ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)];
    expect(parse([...tags, 'e'.repeat(96)]).success).toBe(true);
    expect(parse([...tags, 'e'.repeat(97)]).success).toBe(false);
  });

  it('counts quotation marks around a tag with a space', () => {
    const tags = ['a'.repeat(100), 'b'.repeat(100), 'c'.repeat(100), 'd'.repeat(100)];
    expect(parse([...tags, `e ${'e'.repeat(92)}`]).success).toBe(true);
    expect(parse([...tags, `e ${'e'.repeat(93)}`]).success).toBe(false);
  });

  it('counts an emoji as two, as the composer does', () => {
    expect(parse([`${'a'.repeat(98)}🌊`]).success).toBe(true);
  });

  it.each([
    ['one over 100 characters', ['a'.repeat(101)]],
    ['one over 100 with an emoji, which counts as two', [`${'a'.repeat(99)}🌊`]],
    ['a single Latin character', ['é']],
    ['an empty one', ['  ']],
    ['the same one twice', ['surf', ' surf']],
    ['a comma', ['surf,ice']],
    ['an angle bracket', ['<surf>']],
    ['something that is not text', [1]],
  ])('refuses %s', (_name, tags) => {
    expect(parse(tags).success).toBe(false);
  });
});
