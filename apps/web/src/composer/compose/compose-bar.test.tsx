// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, policy, warmComposer } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const summary = () =>
  screen.getByRole('button', { name: /^(Goes out|No time|Stays a draft|Asks for approval)/ });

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
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(summary().textContent).toBe(`No time picked yet ${zone}`);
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

  it('promises no publishing while it asks for approval', async () => {
    mount(({ path }) =>
      path.endsWith('/approval-policy') ? Response.json(policy('required')) : undefined,
    );
    await screen.findByLabelText('Text');
    fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
    await waitFor(() => expect(summary().textContent).toBe('Asks for approval without a time'));
    fireEvent.click(screen.getByRole('radio', { name: 'Schedule' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2031-01-13' } });
    fireEvent.change(screen.getByLabelText('Time'), { target: { value: '09:45' } });
    expect(summary().textContent).toMatch(/^Asks for approval for Mon, Jan 13, 2031, 9:45\sAM /);
    expect(screen.queryByText(/Goes out/)).toBeNull();
  });

  it('opens the choices when the server refuses the time', async () => {
    const details = [{ path: 'body.scheduleLocal', code: 'in_past' }];
    mount(({ path }) =>
      path.endsWith('/schedule')
        ? Response.json({ error: { code: 'unprocessable', message: '', details } }, { status: 422 })
        : undefined,
    );
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Hello' } });
    fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }));
    expect(summary().getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    expect(await screen.findByText(/^That time has already passed/)).toBeDefined();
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
