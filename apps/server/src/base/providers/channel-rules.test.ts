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

// The web tests read the channels list from these files; regenerate one from this output when it fails.
const WEB_FIXTURES = '../../../../web/src/records/channels/testing';

function webFixture(name: string): unknown {
  return JSON.parse(readFileSync(join(import.meta.dirname, WEB_FIXTURES, name), 'utf8'));
}

function sentFor<T>(read: (entry: ProviderEntry) => T): Record<string, T> {
  return Object.fromEntries(
    manifests.map((manifest) => [manifest.id, read({ manifest } as ProviderEntry)]),
  );
}

describe('the web test fixtures of what the lists send', () => {
  it('match the post type rules for every provider', () => {
    expect(webFixture('post-types.json')).toEqual(
      sentFor((entry) => providerRules(entry, {}).postTypes),
    );
  });

  it('match the connect path, consent and insights for every provider', () => {
    const abilities = sentFor((entry) => {
      const { needsConsent, insightsAvailable } = providerRules(entry, {});
      return { connect: entry.manifest.auth.connect, needsConsent, insightsAvailable };
    });
    expect(webFixture('abilities.json')).toEqual(abilities);
  });
});
