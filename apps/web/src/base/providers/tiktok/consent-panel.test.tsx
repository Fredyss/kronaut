// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { NO_CHOICES } from './consent.ts';
import { ConsentPanel } from './consent-panel.tsx';
import type { ConsentEntry } from './use-consents.ts';

afterEach(cleanup);

it.each([
  ['Ada', 'TikTok: Ada'],
  ['TikTok', 'TikTok'],
])('names the network once in the title for the channel %s', (label, title) => {
  const entry = {
    channel: { id: 'acct_1', label },
    live: { isPending: true },
    choices: NO_CHOICES,
    consent: null,
    set: () => undefined,
  } as unknown as ConsentEntry;
  render(<ConsentPanel entry={entry} disabled={false} />);
  expect(screen.getByRole('group').querySelector('legend')?.textContent).toBe(title);
});
