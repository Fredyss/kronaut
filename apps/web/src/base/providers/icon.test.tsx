// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ProviderIcon } from './icon.tsx';
import { knownProviders } from './ui.ts';

afterEach(cleanup);

const SPRITE = readFileSync(join(import.meta.dirname, 'networks.svg'), 'utf8');

it.each(knownProviders())('draws the logo of %s from the sprite', (provider) => {
  const { container } = render(<ProviderIcon provider={provider} />);
  expect(container.querySelector('use')?.getAttribute('href')).toMatch(
    new RegExp(`networks.*\\.svg#${provider}$`),
  );
  expect(SPRITE).toContain(`<symbol id="${provider}"`);
});

it('falls back to a dot for a network it does not know', () => {
  const { container } = render(<ProviderIcon provider="toString" />);
  expect(container.querySelector('svg')).toBeNull();
  expect(container.querySelector('span[aria-hidden="true"]')).not.toBeNull();
});
