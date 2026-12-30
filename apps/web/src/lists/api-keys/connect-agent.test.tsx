// @vitest-environment happy-dom
import { Toaster } from '@kronaut/ui';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { agentConfig, claudeConnectorLink } from './agent-config.ts';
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
      'Claude app',
      'Claude Desktop with a key',
      'ChatGPT',
      'Gemini app',
      'Grok app',
      'Cursor and other clients',
      'Codex',
      'Hermes Agent',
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

  it.each([
    ['Claude app', /^Add to Claude opens Claude/],
    ['ChatGPT', /^On chatgpt\.com\/plugins/],
    ['Gemini app', /^On gemini\.google\.com/],
    ['Grok app', /^On grok\.com\/connectors/],
  ])('shows sign-in steps without a key or configuration for %s', (name, hint) => {
    mount();
    fireEvent.click(screen.getByRole('button', { name }));
    expect(pressed()).toEqual([name]);
    expect(screen.getByText(hint)).toBeTruthy();
    expect(screen.getByText(/^No API key needed/)).toBeTruthy();
    expect(screen.getByText(/ACCESS_EXEMPT_AGENT_AUTH/)).toBeTruthy();
    expect(document.querySelector('pre')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Copy configuration' })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByText(/^Replace <your API key>/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Copy address' })).toBeTruthy();
  });

  it('opens the connector window in Claude with the name and address filled in', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Claude app' }));
    const link = screen.getByRole('link', { name: 'Add to Claude' });
    expect(link.getAttribute('href')).toBe(claudeConnectorLink(address));
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('says what Cloudflare Access blocks before it offers the button', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Claude app' }));
    const note = screen.getByText(/ACCESS_EXEMPT_AGENT_AUTH/);
    const link = screen.getByRole('link', { name: 'Add to Claude' });
    expect(note.compareDocumentPosition(link)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('offers the Claude button for no other app', () => {
    mount();
    const group = screen.getByRole('group', { name: 'Agent client' });
    for (const button of within(group).getAllByRole('button')) {
      if (button.textContent === 'Claude app') continue;
      fireEvent.click(button);
      expect(screen.queryByRole('link', { name: 'Add to Claude' })).toBeNull();
    }
  });

  it('keeps a key route for Claude Desktop, with the Cloudflare headers', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Claude Desktop with a key' }));
    expect(screen.getByText(/^Put this in claude_desktop_config\.json/)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'My server is behind Cloudflare Access' }),
    );
    expect(shownConfig()).toBe(agentConfig('claude_desktop', { address, cloudflare: true }));
    expect(shownConfig()).toContain('CF-Access-Client-Id');
  });

  it('shows the Hermes Agent configuration with its setup hint', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Hermes Agent' }));
    expect(shownConfig()).toBe(agentConfig('hermes', { address, cloudflare: false }));
    expect(screen.getByText(/^Add this to ~\/\.hermes\/config\.yaml/)).toBeTruthy();
  });

  it('copies exactly the shown configuration', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard(writeText);
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Hermes Agent' }));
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
