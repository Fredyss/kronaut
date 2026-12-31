import { expect, it } from 'vitest';
import { distinctImages } from './distinct-images.ts';

it('collects distinct images across contents', () => {
  const [a, b] = [{ id: 'a' }, { id: 'b' }];
  expect(distinctImages([[a], [a, b]])).toEqual([
    { image: a, content: 0, index: 0 },
    { image: b, content: 1, index: 1 },
  ]);
});
