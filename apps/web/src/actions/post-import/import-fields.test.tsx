// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { channel } from '../../composer/compose/testing.tsx';
import type { Channel } from '../../records/channels/queries.ts';
import { ImportFields } from './import-fields.tsx';

afterEach(cleanup);

it('names a channel called after its network once', () => {
  const channels = [
    channel('acct_1', 'instagram', 'Instagram'),
    channel('acct_2', 'instagram', 'Studio'),
  ] as unknown as readonly Channel[];
  const settings = {
    defaults: new Set<string>(),
    setDefaults: () => undefined,
    tz: 'Europe/Bratislava',
    setTz: () => undefined,
  };
  render(
    <ImportFields channels={channels} settings={settings} fileName={null} pick={() => undefined} />,
  );
  expect(screen.getByRole('checkbox', { name: 'Instagram' })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'Studio Instagram' })).toBeDefined();
});
