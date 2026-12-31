// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ME_KEY } from '../../base/api/me.ts';
import { clearToasts, jpeg, mount, pickFiles, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  clearToasts();
});

const ENDED = 'Your session has expired. Sign in again.';
const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

async function saving() {
  const answer = Promise.withResolvers<Response>();
  const server = { isOver: false };
  const app = mount(({ method, path }) => {
    if (path === '/v1/me' && server.isOver) return refused(401, 'unauthenticated');
    return method === 'POST' ? answer.promise.then((response) => response.clone()) : undefined;
  });
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  const publish = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    await waitFor(() => expect(app.mutations()).toHaveLength(1));
  };
  const fail = (status: number, code: string) =>
    act(async () => answer.resolve(refused(status, code)));
  const press = (name: string) => screen.findByRole('button', { name }).then(fireEvent.click);
  return { ...app, server, publish, fail, press, at: () => app.router.state.location };
}

const toSignIn = { pathname: '/login', search: { reason: 'expired' } };

warmComposer();

it('asks about the post and leads to the sign-in page when the save is refused', async () => {
  const { publish, fail, press, at } = await saving();
  await publish();
  await fail(401, 'unauthenticated');
  await press('Discard');
  await waitFor(() => expect(at()).toMatchObject(toSignIn));
});

it('does so too when something else notices it during the save', async () => {
  const { queryClient, server, publish, fail, press, at } = await saving();
  await publish();
  server.isOver = true;
  await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  await fail(500, 'internal');
  await press('Discard');
  await waitFor(() => expect(at()).toMatchObject(toSignIn));
});

it.each(['a post', 'a picture'])('says why %s was refused to who stays', async (what) => {
  const { publish, fail, press } = await saving();
  if (what === 'a picture') pickFiles([jpeg('cat.jpg')]);
  await publish();
  await fail(401, 'unauthenticated');
  await press('Keep editing');
  expect((await screen.findByRole('alert')).textContent).toContain(ENDED);
  expect(screen.getByLabelText('Text')).toHaveProperty('value', 'Hello');
});
