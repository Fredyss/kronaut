// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { m } from '../locale/i18n.ts';
import { resetUnconfirmed, Unconfirmed } from './unconfirmed.tsx';

afterEach(cleanup);

const lost = { class: 'ambiguous', text: 'Not confirmed.' } as const;

function write(overrides: object = {}) {
  return {
    failure: lost,
    retrySafe: true,
    isPending: false,
    retry: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
}

it('offers a retry of the lost write, with the promise for a safe kind', () => {
  const lostWrite = write();
  render(<Unconfirmed write={lostWrite} />);
  expect(screen.getByRole('alert').textContent).toContain('Not confirmed.');
  expect(screen.getByText(m.write_retry_safe())).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: m.write_retry() }));
  expect(lostWrite.retry).toHaveBeenCalledOnce();
});

it('offers the retry without the promise for a copy or repeatable create', () => {
  render(<Unconfirmed write={write({ retrySafe: false })} />);
  expect(screen.getByRole('button', { name: m.write_retry() })).toBeDefined();
  expect(screen.queryByText(m.write_retry_safe())).toBeNull();
});

it('shows nothing for any other failure', () => {
  const refused = { class: 'generic', code: 'not_found', text: 'Gone.' } as const;
  const { container } = render(<Unconfirmed write={write({ failure: refused })} />);
  expect(container.textContent).toBe('');
});

it('drops the offer once the form is edited, and only for a lost answer', () => {
  const lostWrite = write();
  resetUnconfirmed(lostWrite);
  expect(lostWrite.reset).toHaveBeenCalledOnce();
  const refused = write({ failure: { class: 'generic', code: 'x', text: '' } });
  resetUnconfirmed(refused);
  expect(refused.reset).not.toHaveBeenCalled();
});
