import { expect, it } from 'vitest';
import { FULL_FORMAT, parseManifest } from './manifest.ts';

it('reads the manifest of a backup from before the media keys', () => {
  const manifest = {
    format: FULL_FORMAT,
    created_at: '2026-10-23T09:30:00.000Z',
    schema_version: 90,
    kek_versions: [1],
    media: { files: 2, bytes: 10, skipped: 0 },
  };
  expect(parseManifest(Buffer.from(JSON.stringify(manifest)))).toEqual({
    ...manifest,
    media_keys: {},
  });
});
