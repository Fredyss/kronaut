// @vitest-environment happy-dom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const summary = () => screen.getByRole('button', { name: /^(Goes out|No time|Stays a draft)/ });

async function start() {
  mount();
  await screen.findByLabelText('Text');
}

warmComposer();

describe('the bottom bar', () => {
  it('says when the post goes out for each choice', async () => {
    await start();
    expect(summary().textContent).toBe('Goes out right away');
    fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
    expect(summary().textContent).toBe('Stays a draft');
    fireEvent.click(screen.getByRole('radio', { name: 'Schedule' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '' } });
    expect(summary().textContent).toBe('No time picked yet');
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2031-01-13' } });
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '09:45' } });
    expect(summary().textContent).toMatch(/^Goes out Mon, Jan 13, 2031, 9:45\sAM /);
    fireEvent.change(await screen.findByLabelText('Repeat'), { target: { value: 'daily' } });
    expect(summary().textContent).toMatch(/ · Daily$/);
  });

  it('opens the choices from the summary and by itself on an error', async () => {
    await start();
    expect(summary().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(summary());
    expect(summary().getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(summary());
    expect(summary().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(summary().getAttribute('aria-expanded')).toBe('true');
  });

  it('switches between the text and the preview and keeps what was written', async () => {
    await start();
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Hello' } });
    const toggles = () => screen.getAllByRole('button', { name: 'Preview' });
    const [toggle] = toggles();
    if (toggle === undefined) throw new Error('no toggle');
    fireEvent.click(toggle);
    expect(toggles().every((button) => button.getAttribute('aria-pressed') === 'true')).toBe(true);
    fireEvent.click(toggle);
    expect(toggles().every((button) => button.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect((screen.getByLabelText('Text') as HTMLTextAreaElement).value).toBe('Hello');
  });
});
