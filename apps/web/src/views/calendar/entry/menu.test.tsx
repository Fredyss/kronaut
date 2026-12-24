// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
});
