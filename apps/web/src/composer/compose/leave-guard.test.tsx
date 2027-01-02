// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { mount, type Override, post, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(cleanup);

const POSTS = '/v1/workspaces/ws_1/posts';
const answer = (code: string, status: number) =>
  Response.json({ error: { code, message: '' } }, { status });
const silentOn =
  (silent: string): Override =>
  ({ method, path }) =>
    method === 'POST' && path === silent ? answer('unavailable', 503) : undefined;

async function leaveAfterSave(override: Override, text = 'Hello') {
  const app = mount(override);
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: text } });
  fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('link', { name: 'Back' }));
  const question = await screen.findByRole('alertdialog');
  const press = (name: string) => fireEvent.click(within(question).getByRole('button', { name }));
  return { question, press, at: () => app.router.state.location.pathname };
}

warmComposer();

it('says that a post whose schedule got no answer may go out, and leads to it', async () => {
  const { question, press, at } = await leaveAfterSave(silentOn(`${POSTS}/post_1/schedule`));
  expect(question.textContent).toContain('Leave this post?');
  expect(question.textContent).toContain('scheduled or published it if you asked for that.');
  press('Open the post');
  await waitFor(() => expect(at()).toBe('/posts/post_1'));
});

it('leaves that post as it is', async () => {
  const { press, at } = await leaveAfterSave(silentOn(`${POSTS}/post_1/schedule`));
  press('Leave');
  await waitFor(() => expect(at()).toBe('/'));
});

it('has no post to lead to when creating it got no answer', async () => {
  const { question } = await leaveAfterSave(silentOn(POSTS));
  expect(question.textContent).toContain('Leave this post?');
  expect(within(question).queryByRole('button', { name: 'Open the post' })).toBeNull();
});

it('says that nothing is saved when the server refused to create it', async () => {
  const { question } = await leaveAfterSave(({ method, path }) =>
    method === 'POST' && path === POSTS ? answer('rate_limited', 429) : undefined,
  );
  expect(question.textContent).toContain("What you've written so far isn't saved.");
});

it('asks even when the time of an opened post is back to what it was', async () => {
  const text = [{ type: 'text', text: 'Hello' }];
  const doc = { type: 'doc', content: [{ type: 'paragraph', content: text }] };
  const base = post('scheduled', 'scheduled');
  const opened = {
    ...base,
    scheduleMode: 'instant',
    scheduleLocal: '2999-03-01T09:30:00',
    scheduleTz: 'Europe/Vienna',
    items: [{ position: 0, role: 'main', doc, media: [] }],
    destinations: base.destinations.slice(0, 1),
  };
  const silent = silentOn(`${POSTS}/post_1/reschedule`);
  mount(
    (call, count) =>
      silent(call, count) ?? (call.path === `${POSTS}/post_1` ? Response.json(opened) : undefined),
    '/compose?post=post_1',
  );
  const time = await screen.findByLabelText('Time');
  fireEvent.change(time, { target: { value: '10:45' } });
  fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
  await screen.findByRole('alert');
  fireEvent.change(time, { target: { value: '09:30' } });
  fireEvent.click(screen.getByRole('link', { name: 'Back' }));
  expect((await screen.findByRole('alertdialog')).textContent).toContain('Leave this post?');
});
