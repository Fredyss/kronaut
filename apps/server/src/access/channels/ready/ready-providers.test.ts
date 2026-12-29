import { manifests } from '@kronaut/providers/manifests';
import { describe, expect, it } from 'vitest';
import { signingKeyReady } from './ready-providers.ts';

function manifest(id: string) {
  return manifests.find((m) => m.id === id);
}

describe('signingKeyReady', () => {
  it.each([
    ['bluesky', 'none', false],
    ['bluesky', 'pending', false],
    ['bluesky', 'active', true],
    ['x_com', 'none', true],
    ['x_com', 'pending', false],
    ['x_com', 'active', true],
  ] as const)('for %s with %s keys is %s', (provider, key, ready) => {
    expect(signingKeyReady(manifest(provider), key)).toBe(ready);
  });
});
