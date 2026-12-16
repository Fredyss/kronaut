import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { manifests } from '@kronaut/providers/manifests';
import { describe, expect, it } from 'vitest';
import { providerRules } from './channel-rules.ts';
import type { ProviderEntry } from './providers.ts';

function mediaOf(provider: string, capabilities: unknown = {}) {
  const manifest = manifests.find(({ id }) => id === provider);
  const entry = { manifest } as ProviderEntry;
  return providerRules(entry, capabilities).postTypes.map(({ id, media }) => ({ id, media }));
}

describe('the media rules a channel carries', () => {
  it('names each post type its count, image types and sizes, and total size', () => {
    const images = { mimes: ['image/jpeg', 'image/png'], maxBytes: 8_000_000 };
    expect(mediaOf('pinterest')).toEqual([
      {
        id: 'pin',
        media: { minCount: 1, maxCount: 1, mixed: false, maxTotalBytes: 8_000_000, image: images },
      },
      {
        id: 'video',
        media: { minCount: 1, maxCount: 1, mixed: false, maxTotalBytes: null, image: null },
      },
      {
        id: 'carousel',
        media: { minCount: 2, maxCount: 5, mixed: false, maxTotalBytes: 8_000_000, image: images },
      },
    ]);
  });

  it('says when a post type takes images and video together', () => {
    expect(mediaOf('telegram')).toEqual([
      {
        id: 'message',
        media: { minCount: 0, maxCount: 0, mixed: false, maxTotalBytes: null, image: null },
      },
      {
        id: 'media',
        media: {
          minCount: 1,
          maxCount: 10,
          mixed: true,
          maxTotalBytes: 50_000_000,
          image: { mimes: ['image/jpeg', 'image/png'], maxBytes: 10_000_000 },
        },
      },
    ]);
  });
});

// The web tests read the channels list from this file; regenerate it from this output when it fails.
const WEB_FIXTURE = '../../../../web/src/records/channels/testing/post-types.json';

describe('the web test fixture of post type rules', () => {
  it('matches what the channels list sends for every provider', () => {
    const sent = Object.fromEntries(
      manifests.map((manifest) => [
        manifest.id,
        providerRules({ manifest } as ProviderEntry, {}).postTypes,
      ]),
    );
    const fixture: unknown = JSON.parse(
      readFileSync(join(import.meta.dirname, WEB_FIXTURE), 'utf8'),
    );
    expect(fixture).toEqual(sent);
  });
});
