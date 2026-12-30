export const TAGS_MAX = 500;
export const TAG_MAX = 100;

const FORBIDDEN = /[<>]/;
const LATIN_1_END = 0xff;

function tooShort(tag: string): boolean {
  return tag.length === 1 && tag.charCodeAt(0) <= LATIN_1_END;
}

export function parseTags(text: string): readonly string[] {
  const tags = text.split(',').map((tag) => tag.normalize('NFC').replace(/\s+/g, ' ').trim());
  return [...new Set(tags.filter((tag) => tag !== ''))];
}

export function finishedTags(text: string): readonly string[] {
  const last = parseTags(text.slice(text.lastIndexOf(',') + 1))[0];
  return parseTags(text).filter((tag) => tag !== last || !tooShort(tag));
}

// YouTube counts a separator between two tags, and a tag with a space as if it stood in quotation marks.
export function tagsLength(tags: readonly string[]): number {
  const quoted = tags.map((tag) => tag.length + (tag.includes(' ') ? 2 : 0));
  return quoted.reduce((sum, length) => sum + length, Math.max(0, tags.length - 1));
}

export function tagsProblems(tags: readonly string[]) {
  return {
    tooLong: tagsLength(tags) > TAGS_MAX,
    longTag: tags.find((tag) => tag.length > TAG_MAX) ?? null,
    shortTag: tags.find(tooShort) ?? null,
    forbidden: tags.some((tag) => FORBIDDEN.test(tag)),
  };
}

export function invalidTags(tags: readonly string[]): boolean {
  const { tooLong, longTag, shortTag, forbidden } = tagsProblems(tags);
  return tooLong || longTag !== null || shortTag !== null || forbidden;
}
