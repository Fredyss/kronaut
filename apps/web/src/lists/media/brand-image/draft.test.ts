import { expect, it } from 'vitest';
import { lengthOf } from './draft.ts';

it.each([
  ['spaces around and between words', ' A \n\t b ', 3],
  ['an accent typed on its own', 'z\u030C', 1],
  ['an emoji', '😀', 1],
  ['characters that draw nothing', 'a\u00AD\u200Bb\uFEFF\u2764\uFE0F', 3],
  ['a next-line character', 'a\u0085b', 3],
])('counts %s as the server does', (_name, text, length) => {
  expect(lengthOf(text)).toBe(length);
});
