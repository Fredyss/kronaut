// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { LocaleContext } from '../../base/locale/context.ts';
import { channel } from '../../composer/compose/testing.tsx';
import type { Channel } from '../../records/channels/queries.ts';
import { ChannelChoices } from './feed-fields.tsx';

afterEach(cleanup);

it('names a channel called after its network once', () => {
  const channels = [
    channel('acct_1', 'instagram', 'Instagram'),
    channel('acct_2', 'instagram', 'Studio'),
  ] as unknown as readonly Channel[];
  render(
    <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
      <ChannelChoices
        channels={channels}
        selected={new Set(['acct_1'])}
        mode="draft"
        errors={[]}
        onChange={() => undefined}
      />
    </LocaleContext.Provider>,
  );
  expect(screen.getByRole('checkbox', { name: 'Instagram' })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'Studio Instagram' })).toBeDefined();
});
