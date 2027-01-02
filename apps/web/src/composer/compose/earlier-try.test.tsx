// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { mount, post, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(cleanup);

const POST_PATH = '/v1/workspaces/ws_1/posts/post_1';
const silence = () =>
  Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 });

async function keptAfterLost(summary: string, state: string) {
  const app = mount(({ method, path }) => {
    if (path === `${POST_PATH}/schedule`) return silence();
    if (path === `${POST_PATH}/unschedule`) return Response.json(post('draft', 'draft'));
    return method === 'GET' && path === POST_PATH ? Response.json(post(summary, state)) : undefined;
  });
  const at = () => app.router.state.location.pathname;
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  return { ...app, at };
}

warmComposer();

it('takes a schedule back whose answer got lost before it says that the draft is saved', async () => {
  const { at, mutations } = await keptAfterLost('scheduled', 'scheduled');
  await waitFor(() => expect(at()).toBe('/posts/post_1'));
  expect(mutations().at(-1)?.path).toBe(`${POST_PATH}/unschedule`);
});

it('leads to the post when it already went out, and asks before the form is dropped', async () => {
  const { at } = await keptAfterLost('completed_all', 'published');
  const link = await screen.findByRole('link', { name: 'Open the post' });
  expect(screen.getByRole('alert').textContent).toContain("The post wasn't changed.");
  fireEvent.click(link);
  fireEvent.click(await screen.findByRole('button', { name: 'Discard' }));
  await waitFor(() => expect(at()).toBe('/posts/post_1'));
});
