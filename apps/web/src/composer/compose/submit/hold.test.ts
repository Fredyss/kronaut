// @vitest-environment happy-dom
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useHeld } from '../../../base/ui/use-stay.ts';
import { harness, input, POST_PATH } from './testing.ts';

const heldNow = () => renderHook(useHeld).result.current;

it('holds the page by itself from the upload to the last request', async () => {
  const held: (readonly [string, string | null])[] = [];
  const { submit } = harness('scheduled', ({ line }) => {
    held.push([line, heldNow()]);
    if (!line.endsWith('/media')) return undefined;
    return Response.json({ id: 'media_1', aiGenerated: false }, { status: 201 });
  });
  const { content } = input('Hello');
  const file = new File(['image'], 'cat.png', { type: 'image/png' });
  const images = [{ id: 'local', file, altText: '', aiGenerated: false }];
  await submit(input('Hello', { content: { ...content, images } }));
  expect(held).toEqual([
    ['POST /v1/workspaces/ws_1/media', null],
    [`POST ${POST_PATH}/unschedule`, 'post'],
    [`PATCH ${POST_PATH}`, 'post'],
    [`POST ${POST_PATH}/schedule`, 'post'],
  ]);
  expect(heldNow()).toBeNull();
});
