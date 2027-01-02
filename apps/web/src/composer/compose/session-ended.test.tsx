// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ME_KEY } from '../../base/api/me.ts';
import {
  clearToasts,
  jpeg,
  MEDIA_ASSET,
  MEDIA_ID,
  mount,
  pickFiles,
  post,
  warmComposer,
} from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  clearToasts();
});

const ENDED = 'Your session has expired. Sign in again.';
const isOfChannels = ({ queryKey }: { queryKey: readonly unknown[] }) =>
  queryKey.includes('channels');
const GENERIC = 'Something went wrong. Try again.';
const refused = (status: number, code: string) =>
  Response.json({ error: { code, message: '' } }, { status });

async function saving() {
  const answer = Promise.withResolvers<Response>();
  const server = { isOver: false };
  const app = mount(({ method, path }) => {
    if (path === '/v1/me' && server.isOver) return refused(401, 'unauthenticated');
    if (path.endsWith('/channels') && server.isOver) return refused(401, 'unauthenticated');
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

it('keeps the channels and their choice for who stays, and says there too why', async () => {
  const { queryClient, server, mutations, publish, fail, press } = await saving();
  await publish();
  server.isOver = true;
  await fail(401, 'unauthenticated');
  await press('Keep editing');
  await act(() => queryClient.refetchQueries({ predicate: isOfChannels }));
  await waitFor(() => expect(screen.getAllByText(ENDED)).toHaveLength(2));
  expect(screen.queryByText(GENERIC)).toBeNull();
  const ticked = screen.getByRole('checkbox', { name: /Ada on Bluesky/ });
  expect(ticked).toHaveProperty('checked', true);
  await press('Publish now');
  await waitFor(() => expect(mutations()).toHaveLength(2));
});

const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const DOC = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
};
const SAVED = post('draft', 'draft');
const DRAFT = {
  ...{ ...SAVED, id: POST_ID, destinations: SAVED.destinations.slice(0, 1) },
  items: [{ position: 0, role: 'main', doc: DOC, media: [] }],
};

it.each([
  ['an opened post', `/compose?post=${POST_ID}`],
  ['a picture of the library', `/compose?image=${MEDIA_ID}`],
])('keeps what was typed when the session ends at %s', async (_, url) => {
  let isOver = false;
  const { queryClient, router } = mount(({ path }) => {
    if (isOver) return refused(401, 'unauthenticated');
    if (path.endsWith(POST_ID)) return Response.json(DRAFT);
    return path.endsWith(MEDIA_ID) ? Response.json(MEDIA_ASSET) : undefined;
  }, url);
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
  isOver = true;
  await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
  const keep = await screen.findByRole('button', { name: 'Keep editing' });
  expect(screen.getByLabelText('Text')).toHaveProperty('value', 'Hello');
  fireEvent.click(keep);
  await act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
  await act(() => router.preloadRoute({ to: '/media' }));
  expect(queryClient.getQueryData(ME_KEY)).toBeDefined();
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getByLabelText('Text')).toHaveProperty('value', 'Hello');

  fireEvent.click(screen.getByRole('link', { name: 'Media' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  expect(queryClient.getQueryData(ME_KEY)).toBeUndefined();
});

it('asks anew when the session works again and ends once more', async () => {
  const { queryClient, server, press } = await saving();
  const ask = () => act(() => queryClient.refetchQueries({ queryKey: ME_KEY }));
  for (const isOver of [true, false, true]) {
    server.isOver = isOver;
    await ask();
    if (isOver) await press('Keep editing');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  }
});

it('forgets the session also when an answer from before its end comes late', async () => {
  const late = Promise.withResolvers<Response>();
  let asked = 0;
  const { queryClient, router } = mount(({ path }) => {
    if (path !== '/v1/me') return asked === 0 ? undefined : refused(401, 'unauthenticated');
    asked += queryClient.getQueryData(ME_KEY) === undefined ? 0 : 1;
    if (asked === 0) return undefined;
    return asked === 1 ? late.promise : refused(401, 'unauthenticated');
  });
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
  const account = queryClient.getQueryData(ME_KEY);
  await act(async () => void queryClient.refetchQueries({ queryKey: ME_KEY }));
  await waitFor(() => expect(asked).toBe(1));
  await act(() => queryClient.refetchQueries({ predicate: isOfChannels }));
  const discard = await screen.findByRole('button', { name: 'Discard' });
  await act(async () => late.resolve(Response.json(account)));
  fireEvent.click(discard);
  await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  expect(queryClient.getQueryData(ME_KEY)).toBeUndefined();
});

it('says that the session ended when only the tags were refused', async () => {
  const tag = { id: 'tag_1', name: 'Launch', color: 'teal' };
  mount(({ path, method }) => {
    if (path.endsWith('/tags') && method !== 'GET') return refused(401, 'unauthenticated');
    if (path.endsWith('/tags')) return Response.json({ items: [tag] });
    return path.endsWith(POST_ID) ? Response.json({ ...DRAFT, tags: [tag] }) : undefined;
  }, `/compose?post=${POST_ID}`);
  fireEvent.click(await screen.findByRole('button', { name: /Remove.*Launch|Launch.*Remove/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Keep editing' }));
  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toContain("The tags weren't saved");
  expect(alert.textContent).toContain(ENDED);
});
