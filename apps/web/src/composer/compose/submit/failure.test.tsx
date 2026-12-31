// @vitest-environment happy-dom
import { ApiRequestError } from '@kronaut/sdk';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { m } from '../../../base/locale/i18n.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { channel } from '../testing.tsx';
import { Failure } from './failure.tsx';
import { PastTimeError, RepeatedImageError, SubmitError } from './submit-error.ts';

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

it('names the channel whose version has the same file twice', () => {
  const target = { accountId: 'acct_ma', variant: 0 };
  const image = { index: 2, variant: 0 };
  const error = new SubmitError('upload', new RepeatedImageError(0), [target], image);
  const channels = [channel('acct_ma', 'mastodon', 'Ada on Mastodon')] as readonly object[];
  render(<Failure error={error} channels={channels as readonly Channel[]} />);
  expect(screen.getByRole('alert').textContent).toBe(
    'Ada on Mastodon: Image 3 is the same file as image 1. Remove one of them or add another file.',
  );
});
