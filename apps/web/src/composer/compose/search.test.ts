import { expect, it } from 'vitest';
import { composeSearch } from './search.ts';

const IMAGE = 'media_01jbcdefghjkmnpqrstvwxyz01';
const POST = 'post_01jbcdefghjkmnpqrstvwxyz01';

it('takes an image only by its id, and an opened post before it', () => {
  expect(composeSearch({ image: IMAGE })).toEqual({ image: IMAGE });
  expect(composeSearch({ image: '../users' })).toEqual({});
  expect(composeSearch({ image: [IMAGE] })).toEqual({});
  expect(composeSearch({ image: IMAGE, post: POST })).toEqual({ post: POST });
});
