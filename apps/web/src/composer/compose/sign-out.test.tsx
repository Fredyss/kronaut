// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { clearToasts, jpeg, mount, pickFiles, post, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  clearToasts();
});

const POSTS = '/v1/workspaces/ws_1/posts';
const MEDIA = '/v1/workspaces/ws_1/media';
const LOGOUT = '/v1/auth/logout';

async function written() {
  const creating = Promise.withResolvers<Response>();
  const signingOut = Promise.withResolvers<Response>();
  const uploading = Promise.withResolvers<Response>();
  const app = mount(({ method, path }) => {
    if (path === LOGOUT) return signingOut.promise;
    if (method === 'POST' && path === MEDIA) return uploading.promise;
    return method === 'POST' && path === POSTS ? creating.promise : undefined;
  });
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Ada' }));
  const sent = () => app.mutations().map(({ path }) => path);
  return { creating, signingOut, uploading, sent };
}

async function fail(signingOut: PromiseWithResolvers<Response>): Promise<void> {
  await act(async () => signingOut.resolve(new Response(null, { status: 500 })));
  expect(await screen.findByText(/Signing out didn't work/)).toBeDefined();
  await settled();
}

// What holds the other one goes a moment later. It is kept for the whole page, so each test has to end it.
const settled = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('does not sign out between the requests of a save', async () => {
  const { creating, signingOut, sent } = await written();
  press('Publish now');
  await waitFor(() => expect(sent()).toEqual([POSTS]));
  press('Sign out');
  expect(await screen.findByText(/your change is still being saved/)).toBeDefined();
  await act(async () => creating.resolve(Response.json(post('draft', 'draft'), { status: 201 })));
  await waitFor(() => expect(sent()).toEqual([POSTS, `${POSTS}/post_1/schedule`]));
  await vi.waitFor(() => {
    press('Sign out');
    expect(sent()).toContain(LOGOUT);
  }, 3000);
  await fail(signingOut);
});

it('does not sign out while a picture of a post that is being saved goes up', async () => {
  const { uploading, sent } = await written();
  pickFiles([jpeg('cat.jpg')]);
  press('Publish now');
  await waitFor(() => expect(sent()).toEqual([MEDIA]));
  press('Sign out');
  expect(await screen.findByText(/your change is still being saved/)).toBeDefined();
  await act(async () => uploading.resolve(new Response(null, { status: 500 })));
  await settled();
  expect(sent()).toEqual([MEDIA]);
});

it('goes on after a long upload only when signing out has failed', async () => {
  const { creating, uploading, signingOut, sent } = await written();
  pickFiles([jpeg('cat.jpg')]);
  vi.useFakeTimers({ shouldAdvanceTime: true });
  press('Publish now');
  await waitFor(() => expect(sent()).toEqual([MEDIA]));
  await act(async () => void vi.advanceTimersByTime(61_000));
  vi.useRealTimers();
  press('Sign out');
  await waitFor(() => expect(sent()).toEqual([MEDIA, LOGOUT]));
  const uploaded = { id: 'media_1', aiGenerated: false, processing: 'ready', kind: 'image' };
  await act(async () => uploading.resolve(Response.json(uploaded, { status: 201 })));
  await settled();
  expect(sent()).toEqual([MEDIA, LOGOUT]);
  await fail(signingOut);
  expect(sent()).toEqual([MEDIA, LOGOUT, POSTS]);
  await act(async () => creating.resolve(new Response(null, { status: 500 })));
  await settled();
});

it('starts no save while the person signs out, and does when that fails', async () => {
  const { creating, signingOut, sent } = await written();
  press('Sign out');
  await waitFor(() => expect(sent()).toEqual([LOGOUT]));
  press('Publish now');
  await fail(signingOut);
  expect(sent()).toEqual([LOGOUT]);
  await settled();
  press('Publish now');
  await waitFor(() => expect(sent()).toEqual([LOGOUT, POSTS]));
  await act(async () => creating.resolve(new Response(null, { status: 500 })));
  await settled();
});

warmComposer();
