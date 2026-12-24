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

async function openMenu() {
  const rootRoute = createRootRoute({
    component: () => (
      <EntryActionsContext value={ACTIONS}>
        <EntryMenu post={POST} text="Hello" className="" />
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
