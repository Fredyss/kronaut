// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import {
  COLD,
  clearToasts,
  MEDIA_ASSET,
  MEDIA_ID,
  mount,
  post,
  warmComposer,
} from '../../composer/compose/testing.tsx';
import { PHOTO } from './brand-image/testing.tsx';

vi.mock('../../composer/compose/content/editor.tsx', async () => ({
  default: (await import('../../composer/compose/testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  clearToasts();
});
warmComposer();

const WS = '/v1/workspaces/ws_1';

function held() {
  const waiting: { answer: () => void }[] = [];
  const hold = (body: object) =>
    new Promise<Response>((resolve) => {
      waiting.push({ answer: () => resolve(Response.json(body)) });
    });
  return { waiting, hold };
}

function postWithPhoto() {
  const draft = post('draft', 'draft');
  const text = [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }];
  const media = [{ mediaId: MEDIA_ID, altText: 'x', position: 0 }];
  const item = { position: 0, role: 'main', doc: { type: 'doc', content: text }, media };
  return { ...draft, seriesId: null, items: [item] };
}

it('lets a post that is opening read its media while a save is answered', async () => {
  const saves = held();
  const reads = held();
  const { router } = mount(({ method, path }) => {
    if (path === `${WS}/media`) return Response.json({ items: [PHOTO], nextCursor: null });
    if (path.endsWith('/usage')) return Response.json({ items: [] });
    if (path === `${WS}/media/${PHOTO.id}` && method !== 'GET') return saves.hold(PHOTO);
    if (path === `${WS}/media/${MEDIA_ID}`) return reads.hold({ ...MEDIA_ASSET, previewUrl: null });
    if (path === `${WS}/posts/post_1`) return Response.json(postWithPhoto());
    return undefined;
  }, '/media');
  fireEvent.click(await screen.findByRole('button', { name: /^Image uploaded/ }, COLD));
  const alt = await screen.findByRole('textbox', { name: 'Alt text' });
  fireEvent.change(alt, { target: { value: 'At night' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
  await waitFor(() => expect(saves.waiting).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  await act(() => router.navigate({ to: '/compose', search: { post: 'post_1' } }));
  await waitFor(() => expect(reads.waiting).toHaveLength(1));
  saves.waiting[0]?.answer();
  await screen.findByText('Alt text saved.');
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  reads.waiting[0]?.answer();
  expect(await screen.findByLabelText('Text', {}, { timeout: 500 })).toBeDefined();
  expect(reads.waiting).toHaveLength(1);
});
