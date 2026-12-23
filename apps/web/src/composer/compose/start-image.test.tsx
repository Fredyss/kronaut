// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearToasts,
  MEDIA_ASSET,
  MEDIA_ID,
  mount,
  type Override,
  warmComposer,
} from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

const URL_WITH_IMAGE = `/compose?image=${MEDIA_ID}`;
const POSTS = '/v1/workspaces/ws_1/posts';
const ASSET = { ...MEDIA_ASSET, altText: 'A lamp', previewUrl: 'data:image/jpeg;base64,AAAA' };

const answer =
  (asset: object | null): Override =>
  ({ method, path }) => {
    if (method !== 'GET' || !path.endsWith(`/media/${MEDIA_ID}`)) return undefined;
    return asset === null
      ? Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 })
      : Response.json(asset);
  };

afterEach(() => {
  cleanup();
  clearToasts();
});

warmComposer();

describe('a new post from a library image', () => {
  it('sends the image with its description, without uploading it again', async () => {
    const { calls, mutations } = mount(answer(ASSET), URL_WITH_IMAGE);
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
    fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Instagram/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(mutations().map((call) => call.path)).toContain(POSTS));
    const created = mutations().find((call) => call.path === POSTS);
    expect(created?.body).toMatchObject({
      items: [{ role: 'main', media: [{ mediaId: MEDIA_ID, altText: 'A lamp' }] }],
    });
    expect(calls.some(({ method, path }) => method === 'POST' && path.endsWith('/media'))).toBe(
      false,
    );
  });

  it('can be left at once, and asks once something was written', async () => {
    const { router } = mount(answer(ASSET), URL_WITH_IMAGE);
    const text = await screen.findByLabelText('Text');
    fireEvent.change(text, { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('link', { name: 'Back' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toBe('/compose');
    cleanup();
    const second = mount(answer(ASSET), URL_WITH_IMAGE);
    await screen.findByLabelText('Text');
    fireEvent.click(screen.getByRole('link', { name: 'Back' }));
    await waitFor(() => expect(second.router.state.location.pathname).toBe('/'));
  });

  it.each([
    ['is gone', null],
    ['is still being checked', { ...ASSET, state: 'processing' }],
    ['is a video', { ...ASSET, kind: 'video' }],
  ])('opens empty and says so when the image %s', async (_name, asset) => {
    mount(answer(asset), URL_WITH_IMAGE);
    expect(await screen.findByLabelText('Text')).toBeDefined();
    expect(
      (await screen.findAllByText("The image couldn't be added. It may have been deleted.")).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByDisplayValue('A lamp')).toBeNull();
  });
});
