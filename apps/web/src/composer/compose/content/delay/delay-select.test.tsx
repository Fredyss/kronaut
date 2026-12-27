// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LocaleContext } from '../../../../base/locale/context.ts';
import DelaySelect from './delay-select.tsx';

afterEach(cleanup);

function show(value: number, onChange: (delayMinutes: number | null) => void = () => {}) {
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <DelaySelect label="Delay" value={value} pending={false} onChange={onChange} />
    </LocaleContext.Provider>,
  );
}

const values = () =>
  screen.getAllByRole('option').map((option) => (option as HTMLOptionElement).value);

it('shows a delay that is not one of the choices, in its place', () => {
  show(45);

  expect((screen.getByLabelText('Delay') as HTMLSelectElement).value).toBe('45');
  expect(values().slice(5, 8)).toEqual(['30', '45', '60']);
});

it('gives null for a part that follows at once', () => {
  const onChange = vi.fn();
  show(30, onChange);

  fireEvent.change(screen.getByLabelText('Delay'), { target: { value: '' } });
  expect(onChange).toHaveBeenCalledWith(null);
});
