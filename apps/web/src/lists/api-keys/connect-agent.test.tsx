// @vitest-environment happy-dom
import { Toaster } from '@kronaut/ui';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agentConfig } from './agent-config.ts';
import { McpAddress } from './mcp-address.tsx';

const CLIPBOARD = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

function restoreClipboard(): void {
  if (CLIPBOARD === undefined) {
    Reflect.deleteProperty(navigator, 'clipboard');
    return;
  }
  Object.defineProperty(navigator, 'clipboard', CLIPBOARD);
}

afterEach(() => {
  for (const button of screen.queryAllByRole('button', { name: 'Dismiss' })) {
    fireEvent.click(button);
  }
  cleanup();
  restoreClipboard();
});

const address = `${window.location.origin}/v1/workspaces/ws_1/mcp`;

function mount(): void {
  render(
    <>
      <McpAddress workspaceId="ws_1" />
      <Toaster dismissLabel="Dismiss" />
    </>,
  );
}

function pressed(): string[] {
  const group = screen.getByRole('group', { name: 'Agent client' });
  return within(group)
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent ?? '');
}

function shownConfig(): string {
  return document.querySelector('pre code')?.textContent ?? '';
}

describe('Connect an agent', () => {
  it('shows the address, the clients with Claude Code first and its configuration', () => {
    mount();
    expect(screen.getByText('Connect an agent')).toBeTruthy();
    expect(screen.getByText(address)).toBeTruthy();
    const group = screen.getByRole('group', { name: 'Agent client' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([
      'Claude Code',
      'Claude Desktop',
      'Cursor and other clients',
      'Codex',
      'Grok (xAI API)',
    ]);
    expect(pressed()).toEqual(['Claude Code']);
    expect(shownConfig()).toBe(agentConfig('claude_code', { address, cloudflare: false }));
    expect(
      screen.getByText(
        'Run this in a terminal. It adds Kronaut to Claude Code in the current project.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Replace <your API key> with a key from the list above. A key is shown only once, when you create it.',
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'MCP adds media only from a link. To upload files it holds, an agent calls the REST API with the same key.',
      ),
    ).toBeTruthy();
  });

  it('switches to Codex and keeps it when Cloudflare is checked', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Codex' }));
    expect(pressed()).toEqual(['Codex']);
    expect(shownConfig()).toBe(agentConfig('codex', { address, cloudflare: false }));
    expect(screen.getByText(/Add this to ~\/\.codex\/config\.toml/)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'My server is behind Cloudflare Access' }),
    );
    expect(pressed()).toEqual(['Codex']);
    expect(shownConfig()).toBe(agentConfig('codex', { address, cloudflare: true }));
  });

  it('copies exactly the shown configuration', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Claude Desktop' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copy configuration' }));
    expect(await screen.findByText('Copied.')).toBeTruthy();
    expect(writeText.mock.calls).toEqual([[shownConfig()]]);
  });

  it('copies the address', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Copy address' }));
    expect(await screen.findByText('Copied.')).toBeTruthy();
    expect(writeText.mock.calls).toEqual([[address]]);
  });

  it('says when the clipboard refuses', async () => {
    stubClipboard(() => Promise.reject(new Error('denied')));
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Copy configuration' }));
    const text = await screen.findByText("Couldn't copy. Select the text and copy it yourself.");
    expect(text.closest('[role]')?.getAttribute('role')).toBe('alert');
  });
});
