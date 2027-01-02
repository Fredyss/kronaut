// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PostSummary } from '../../../records/posts/queries.ts';
import { type EntryActions, EntryActionsContext, EntryMenu } from './menu.tsx';

afterEach(cleanup);

const ACTIONS: EntryActions = {
  role: 'owner',
  show: vi.fn(),
  duplicate: vi.fn(),
  edit: vi.fn(),
  share: vi.fn(),
};

const POST = { id: 'post_1', destinations: [] } as unknown as PostSummary;

async function openMenu(post: PostSummary = POST) {
  const rootRoute = createRootRoute({
    component: () => (
      <EntryActionsContext value={ACTIONS}>
        <EntryMenu post={post} text="Hello" className="" />
      </EntryActionsContext>
    ),
  });
  const router = createRouter({ routeTree: rootRoute, history: createMemoryHistory() });
  render(<RouterProvider router={router} />);
  const button = await screen.findByRole('button', { name: 'Post options: Hello' });
  let top = 300;
  vi.spyOn(button, 'getBoundingClientRect').mockImplementation(() => new DOMRect(600, top, 28, 28));
  fireEvent.click(button);
  expect(screen.getByRole('menu')).toBeDefined();
  return {
    scrollTo(next: number) {
      top = next;
      fireEvent.scroll(document);
    },
    shiftTo(next: number) {
      top = next;
    },
  };
}

describe('the post menu while the page scrolls', () => {
  it('stays open when content above it loads and its button keeps its place', async () => {
    const page = await openMenu();
    page.scrollTo(300);
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('closes when its button moves away', async () => {
    const page = await openMenu();
    page.scrollTo(240);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('follows its button when content above moves it without a scroll', async () => {
    const page = await openMenu();
    const before = Number.parseFloat(screen.getByRole('menu').style.top);
    screen.getByRole('menuitem', { name: 'Preview' }).focus();
    page.shiftTo(353);
    await waitFor(() =>
      expect(Number.parseFloat(screen.getByRole('menu').style.top)).toBe(before + 53),
    );
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Preview' }));
  });

  it('stays open when the menu itself is scrolled right after its button moved', async () => {
    const page = await openMenu();
    page.shiftTo(353);
    fireEvent.scroll(screen.getByRole('menu'));
    expect(screen.queryByRole('menu')).not.toBeNull();
  });
});

describe('the post menu of a video', () => {
  const published = (original: 'stored' | 'cleared' | 'damaged') =>
    ({
      id: 'post_1',
      thumbnail: { kind: 'video', original },
      destinations: [
        { id: 'a', provider: 'instagram', remoteUrl: 'https://www.instagram.com/reel/1/' },
        { id: 'b', provider: 'threads', remoteUrl: null },
      ],
    }) as unknown as PostSummary;

  it.each(['cleared', 'damaged'] as const)(
    'leads to the network once it is %s',
    async (original) => {
      await openMenu(published(original));
      const links = screen.getAllByRole('menuitem', { name: /^View on/ });
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['View on Instagram', 'https://www.instagram.com/reel/1/'],
      ]);
      links[0]?.addEventListener('click', (event) => event.preventDefault());
      fireEvent.click(links[0] as HTMLElement);
      expect(screen.queryByRole('menu')).toBeNull();
    },
  );

  it('has no such link while the file is there', async () => {
    await openMenu(published('stored'));
    expect(screen.queryByRole('menuitem', { name: /^View on/ })).toBeNull();
  });
});
