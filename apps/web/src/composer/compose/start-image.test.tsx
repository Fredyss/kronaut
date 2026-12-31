// @vitest-environment happy-dom
import { focusManager } from '@tanstack/react-query';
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

vi.mock('../../base/api/retry.ts', async (original) => ({
  ...(await original<typeof import('../../base/api/retry.ts')>()),
  sleep: () => Promise.resolve(),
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

  it('has an image whose file is damaged, with the note and a way to add it again', async () => {
    mount(answer({ ...ASSET, original: 'damaged', previewUrl: null }), URL_WITH_IMAGE);
    await screen.findByText(/^The stored file of this image is damaged or missing\./);
    expect(screen.getByRole('button', { name: 'Add the image again' })).toBeDefined();
    expect(screen.getByDisplayValue('A lamp')).toBeDefined();
  });

  it('gets the note when the server refuses the new post because of the file', async () => {
    let original = 'stored';
    mount((call, count) => {
      if (call.path !== `${POSTS}/post_1/schedule`)
        return answer({ ...ASSET, original })(call, count);
      original = 'damaged';
      const details = [{ path: 'destinations.0.items.0.media.0', code: 'media_damaged' }];
      const error = { code: 'preflight_failed', message: '', details };
      return Response.json({ error }, { status: 422 });
    }, URL_WITH_IMAGE);
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
    fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Instagram/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await screen.findByText(/^The stored file of this image is damaged or missing\./);
    expect(screen.getByDisplayValue('A lamp')).toBeDefined();
    expect(screen.getByLabelText('Text')).toMatchObject({ value: 'Hello' });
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
    ['is still being checked', { ...ASSET, state: 'processing', original: null }],
    ['is a video', { ...ASSET, kind: 'video' }],
  ])('opens empty and says so when the image %s', async (_name, asset) => {
    mount(answer(asset), URL_WITH_IMAGE);
    expect(await screen.findByLabelText('Text')).toBeDefined();
    expect(
      (await screen.findAllByText("The image couldn't be added. It may have been deleted.")).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByDisplayValue('A lamp')).toBeNull();
  });

  it.each([404, 403, 503])(
    'keeps what was written after a %i when the tab is seen again',
    async (status) => {
      let reads = 0;
      mount(({ method, path }) => {
        if (method !== 'GET' || !path.endsWith(`/media/${MEDIA_ID}`)) return undefined;
        reads += 1;
        return new Promise((resolve) => {
          const answered = Response.json({ error: { code: 'not_found', message: '' } }, { status });
          setTimeout(() => resolve(answered), 20);
        });
      }, URL_WITH_IMAGE);
      const text = await screen.findByLabelText('Text');
      fireEvent.change(text, { target: { value: 'My words' } });
      const before = reads;
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      await new Promise((resolve) => setTimeout(resolve, 100));
      focusManager.setFocused(undefined);
      expect(reads).toBe(before);
      expect(screen.getByLabelText('Text')).toBe(text);
    },
  );

  it('has the image when only the first read failed', async () => {
    let reads = 0;
    mount((call, before) => {
      const read = answer(ASSET)(call, before);
      if (read === undefined) return undefined;
      reads += 1;
      return reads === 1
        ? Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 })
        : read;
    }, URL_WITH_IMAGE);
    expect(await screen.findByDisplayValue('A lamp')).toBeDefined();
    expect(reads).toBe(2);
  });

  it('goes to the sign-in page when the session ends between two reads', async () => {
    let reads = 0;
    const { router } = mount(({ method, path }) => {
      if (method !== 'GET' || !path.endsWith(`/media/${MEDIA_ID}`)) return undefined;
      reads += 1;
      const [status, code] = reads === 1 ? [503, 'unavailable'] : [401, 'unauthenticated'];
      return Response.json({ error: { code, message: '' } }, { status: status as number });
    }, URL_WITH_IMAGE);
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toMatchObject({ reason: 'expired' });
  });

  it('is not asked for again after the page was left', async () => {
    let reads = 0;
    let fail = () => {};
    const { router } = mount(({ method, path }) => {
      if (method !== 'GET' || !path.endsWith(`/media/${MEDIA_ID}`)) return undefined;
      reads += 1;
      return new Promise((resolve) => {
        const busy = { error: { code: 'unavailable', message: '' } };
        fail = () => resolve(Response.json(busy, { status: 503 }));
      });
    }, URL_WITH_IMAGE);
    await waitFor(() => expect(reads).toBe(1));
    await router.navigate({ to: '/' });
    fail();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(reads).toBe(1);
  });

  it('keeps the AI label the library has', async () => {
    mount(answer({ ...ASSET, aiGenerated: true }), URL_WITH_IMAGE);
    expect(await screen.findByRole('checkbox', { name: 'Image 1 is AI-generated' })).toMatchObject({
      checked: true,
      disabled: true,
    });
  });

  it('asks again on the next new post after one was discarded', async () => {
    const { router } = mount(answer(ASSET), URL_WITH_IMAGE);
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'One' } });
    void router.navigate({ to: '/compose' });
    fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    await waitFor(() => expect(router.state.location.search).toEqual({}));
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Two' } });
    fireEvent.click(screen.getByRole('link', { name: 'Back' }));
    expect(await screen.findByRole('button', { name: 'Keep editing' })).toBeDefined();
  });
});
