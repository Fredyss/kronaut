// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { listed, WS } from '../testing.tsx';
import {
  BOUND,
  button,
  FIRST,
  mountQueue as mount,
  pathOf,
  pressable,
  SECOND,
} from './testing.tsx';

afterEach(cleanup);

const NOTE = 'What should change? (optional)';

warmUp(async () => {
  mount();
  await screen.findByRole('navigation', { name: 'To approve' }, COLD);
  await screen.findByRole('button', { name: 'Approve' }, COLD);
});

describe('approval queue', () => {
  it('lists the posts that wait and marks the open one', async () => {
    mount();
    const queue = await screen.findByRole('navigation', { name: 'To approve' });
    const first = await within(queue).findByRole('link', { name: /Doors at ten/ });
    expect(first.getAttribute('aria-current')).toBe('page');
    const second = within(queue).getByRole('link', { name: /Six kilometres/ });
    expect(second.getAttribute('aria-current')).toBeNull();
    expect(second.getAttribute('href')).toBe('/posts/post_2');
  });

  it('shows a picture where the list has one, and the network where it has none', async () => {
    const thumbnail = { kind: 'image', url: 'http://media.test/a.jpg', durationMs: null };
    mount({
      answer: ({ path }) =>
        path === `${WS}/posts`
          ? {
              items: [{ ...listed(FIRST, null), thumbnail }, listed(SECOND, null)],
              truncated: false,
            }
          : undefined,
    });
    const queue = await screen.findByRole('navigation', { name: 'To approve' });
    const first = await within(queue).findByRole('link', { name: /Doors at ten/ });
    const second = within(queue).getByRole('link', { name: /Six kilometres/ });
    expect(first.querySelector('img')?.getAttribute('src')).toBe('http://media.test/a.jpg');
    expect(second.querySelector('img')).toBeNull();
    fireEvent.error(first.querySelector('img') as HTMLImageElement);
    expect(first.querySelector('img')).toBeNull();
  });

  it('says that a file is damaged, and takes the play mark and the length off its cover', async () => {
    const video = { kind: 'video', url: 'http://media.test/a.jpg', durationMs: 6000 };
    const items = [
      { ...listed(FIRST, null), thumbnail: { ...video, original: 'damaged' } },
      { ...listed(SECOND, null), thumbnail: { ...video, original: 'stored' } },
    ];
    mount({
      answer: ({ path }) => (path === `${WS}/posts` ? { items, truncated: false } : undefined),
    });
    const queue = await screen.findByRole('navigation', { name: 'To approve' });
    const damaged = within(await within(queue).findByRole('link', { name: /Doors at ten/ }));
    const stored = within(within(queue).getByRole('link', { name: /Six kilometres/ }));
    expect(damaged.getByText('File damaged or missing')).toBeDefined();
    expect(damaged.queryByText('0:06')).toBeNull();
    expect(stored.getByText('0:06')).toBeDefined();
    expect(stored.queryByText('File damaged or missing')).toBeNull();
  });

  it('names the time zone of a time only when it is not the reader’s', async () => {
    mount({ zone: 'Pacific/Apia' });
    const queue = await screen.findByRole('navigation', { name: 'To approve' });
    expect((await within(queue).findByRole('link', { name: /Doors/ })).textContent).toMatch(
      /10:00.*Pacific\/Apia/,
    );
    cleanup();
    mount({ zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    const own = await screen.findByRole('navigation', { name: 'To approve' });
    expect((await within(own).findByRole('link', { name: /Doors/ })).textContent).toMatch(
      /10:00\sAM$/,
    );
  });

  it('never says that nothing waits when the list is cut', async () => {
    mount({
      answer: ({ path }) => (path === `${WS}/posts` ? { items: [], truncated: true } : undefined),
    });
    const queue = await screen.findByRole('navigation', { name: 'To approve' });
    expect(await within(queue).findByText(/^This list is full\./)).toBeDefined();
    expect(within(queue).getByText('0+')).toBeDefined();
    expect(within(queue).queryByText('Nothing waits for approval here.')).toBeNull();
  });

  it('opens the next waiting post after a decision and says what was decided', async () => {
    const page = mount({ request: BOUND });
    fireEvent.click(await pressable('Approve'));
    await waitFor(() => expect(pathOf(page)).toBe('/posts/post_2'));
    const said = await screen.findByText('You approved “Doors at ten”.');
    const notice = said.closest('[role=status]') as HTMLElement;
    expect(within(notice).getByRole('link').getAttribute('href')).toBe('/posts/post_1');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(page.writes().map(({ body }) => body)).toEqual([{ decision: 'approve' }]);
  });

  it('holds the buttons of the next post for a second, so a double click decides one post', async () => {
    const page = mount();
    const approve = await pressable('Approve');
    fireEvent.click(approve);
    fireEvent.click(approve);
    await waitFor(() => expect(pathOf(page)).toBe('/posts/post_2'));
    await screen.findByRole('article', { name: /bluesky/ });
    const next = await button('Approve');
    expect(next.disabled).toBe(true);
    fireEvent.click(next);
    await waitFor(() => expect(next.disabled).toBe(false), { timeout: 2000 });
    expect(page.writes()).toHaveLength(1);
  });

  it('stays on the last post and says that nothing else waits', async () => {
    const page = mount({ posts: [FIRST] });
    fireEvent.click(await pressable('Reject'));
    expect(await screen.findByText(/You rejected “Doors at ten”\..+/)).toBeDefined();
    expect(pathOf(page)).toBe('/posts/post_1');
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'To approve' })).toBeNull();
  });

  it('takes no decision on content that belongs to another request', async () => {
    const stale = {
      ...FIRST,
      approval: { requestId: 'req_old', state: 'open', postVersion: 3, resolvedAt: null },
    };
    const page = mount({
      answer: ({ path }) => (path === `${WS}/posts/post_1` ? stale : undefined),
    });
    const approve = await button('Approve');
    expect(approve.disabled).toBe(true);
    expect((await button('Reject')).disabled).toBe(true);
    const reads = () => page.calls.filter(({ path }) => path === `${WS}/posts/post_1`).length;
    await waitFor(() => expect(reads()).toBeGreaterThan(1));
    expect(page.writes()).toEqual([]);
  });
});

describe('asking for changes', () => {
  it('saves the note as a comment, then asks', async () => {
    const page = mount({
      answer: ({ method, path }) =>
        method === 'POST' && path.endsWith('/comments') ? { id: 'comment_1' } : undefined,
    });
    fireEvent.click(await pressable('Ask for changes'));
    expect(page.writes()).toEqual([]);
    expect(
      screen.getByText(/People with a review link to the post can read it too\.$/),
    ).toBeDefined();
    fireEvent.change(await screen.findByLabelText(NOTE), { target: { value: ' Wide cut ' } });
    fireEvent.click(await pressable('Ask for changes'));
    await waitFor(() => expect(page.writes()).toHaveLength(2));
    expect(page.writes().map(({ path, body }) => [path, body])).toEqual([
      [`${WS}/posts/post_1/comments`, { body: 'Wide cut' }],
      [`${WS}/approval-requests/req_post_1/decisions`, { decision: 'request_changes' }],
    ]);
  });

  it('decides nothing when the note cannot be saved', async () => {
    const page = mount();
    fireEvent.click(await pressable('Ask for changes'));
    fireEvent.change(await screen.findByLabelText(NOTE), { target: { value: 'Wide cut' } });
    fireEvent.click(await pressable('Ask for changes'));
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(page.writes().map(({ path }) => path)).toEqual([`${WS}/posts/post_1/comments`]);
    expect(pathOf(page)).toBe('/posts/post_1');
  });

  it('cannot go back while the note is being saved', async () => {
    let save: (() => void) | undefined;
    const held = new Promise<void>((resolve) => {
      save = resolve;
    });
    const page = mount({
      answer: ({ method, path }) =>
        method === 'POST' && path.endsWith('/comments')
          ? held.then(() => ({ id: 'comment_1' }))
          : undefined,
    });
    fireEvent.click(await pressable('Ask for changes'));
    fireEvent.change(await screen.findByLabelText(NOTE), { target: { value: 'Wide cut' } });
    fireEvent.click(await pressable('Ask for changes'));
    await waitFor(() => expect(page.writes()).toHaveLength(1));
    const back = await button('Not now');
    expect(back.disabled).toBe(true);
    fireEvent.click(back);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    save?.();
    await waitFor(() => expect(page.writes()).toHaveLength(2));
    expect(page.writes()[1]?.body).toEqual({ decision: 'request_changes' });
  });

  it('sends one decision when two buttons are pressed at once', async () => {
    const page = mount();
    const approve = await pressable('Approve');
    const reject = await pressable('Reject');
    act(() => {
      approve.click();
      reject.click();
    });
    await waitFor(() => expect(pathOf(page)).toBe('/posts/post_2'));
    expect(page.writes().map(({ body }) => body)).toEqual([{ decision: 'approve' }]);
  });

  it('asks without a note, and goes back without deciding', async () => {
    const page = mount();
    fireEvent.click(await pressable('Ask for changes'));
    fireEvent.click(await pressable('Not now'));
    expect(document.activeElement).toBe(await button('Ask for changes'));
    expect(await button('Approve')).toBeDefined();
    expect(page.writes()).toEqual([]);
    fireEvent.click(await pressable('Ask for changes'));
    fireEvent.click(await pressable('Ask for changes'));
    await waitFor(() => expect(page.writes()).toHaveLength(1));
    expect(page.writes()[0]?.body).toEqual({ decision: 'request_changes' });
  });
});
