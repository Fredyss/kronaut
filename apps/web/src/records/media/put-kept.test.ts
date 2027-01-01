import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { putKept } from './put-kept.ts';

const DAY = '2030-01-14T10:00:00.000Z';
const video = (id: string) => ({ id, kept: false, clearsOn: DAY, altText: `alt of ${id}` });
const ANSWER = { id: 'media_1', kept: true, clearsOn: null, altText: 'an older one' };
const KEPT = { ...video('media_1'), kept: true, clearsOn: null };

function shown(key: string, data: unknown) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(['media', 'ws_1', key], data);
  putKept(queryClient, 'ws_1', ANSWER);
  return queryClient.getQueryData(['media', 'ws_1', key]);
}

it('shows the answer in the library, in an open panel and on a post, and changes nothing else', () => {
  const page = (...items: unknown[]) => ({ items, nextCursor: null });
  const list = { pages: [page(video('media_2')), page(video('media_1'))], pageParams: [null, 'x'] };
  expect(shown('list', list)).toEqual({ ...list, pages: [list.pages[0], page(KEPT)] });
  expect(shown('asset', video('media_1'))).toEqual(KEPT);
  expect(shown('previews', [video('media_1'), video('media_2')])).toEqual([KEPT, video('media_2')]);
});

it.each([
  ['a read without data yet', undefined],
  ['another video', video('media_2')],
  ['the numbers of the storage page', { clearAfterDays: 14, held: [{ videos: [] }] }],
])('leaves %s alone', (_what, data) => {
  expect(shown('any', data)).toBe(data);
});

it('stays within the workspace', () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(['media', 'ws_2', 'asset'], video('media_1'));
  putKept(queryClient, 'ws_1', ANSWER);
  expect(queryClient.getQueryData(['media', 'ws_2', 'asset'])).toEqual(video('media_1'));
});
