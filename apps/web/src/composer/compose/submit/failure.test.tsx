// @vitest-environment happy-dom
import { ApiRequestError } from '@kronaut/sdk';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { m } from '../../../base/locale/i18n.ts';
import { Failure } from './failure.tsx';
import { PastTimeError, SubmitError } from './submit-error.ts';

afterEach(cleanup);

function headline(code: string): string | null {
  const cause = new ApiRequestError(409, { error: { code, message: '' } });
  render(<Failure error={new SubmitError('update', cause, [])} channels={[]} />);
  return screen.getByRole('alert').querySelector('p')?.textContent ?? null;
}

it.each([
  ['version_conflict', () => m.compose_error_conflict()],
  ['not_editable', () => m.error_not_editable()],
  ['destination_live', () => m.error_destination_live()],
  ['idempotency_key_reused', () => m.error_try_again()],
])('heads a 409 %s with its own words', (code, words) => {
  expect(headline(code)).toBe(words());
});

it('says that the chosen time passed while saving', () => {
  render(<Failure error={new SubmitError('unschedule', new PastTimeError(), [])} channels={[]} />);
  expect(screen.getByRole('alert').textContent).toBe(m.issue_in_past());
});
