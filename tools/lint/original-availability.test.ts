import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ORIGINALS, originalReaders } from './original-availability.ts';
import { serverSources } from './routes.ts';

describe('who decides whether the original of a photo or video can be used', () => {
  it('is one place in the server', () => {
    const sources = serverSources(join(import.meta.dirname, '..', '..'));
    expect(sources.get(ORIGINALS)).toContain('original_purged_at');
    expect(originalReaders(sources)).toEqual([]);
  });

  it('finds a file that decides on its own', () => {
    const source = "if (row.state === 'ready' && row.original_purged_at === null) publish(row);";
    const sources = new Map([
      [ORIGINALS, source],
      ['apps/server/src/records/original-availability/listing.ts', source],
      ['apps/server/src/actors/media/access.ts', source],
      ['apps/server/src/actors/media/access.db.test.ts', source],
      ['apps/server/src/flow/posts/draft/items.ts', "if (originalOf(row) !== 'stored') return;"],
      ['apps/server/src/flow/posts/schedule/content.ts', 'if (row.damaged_at !== null) refuse();'],
    ]);
    expect(originalReaders(sources)).toEqual([
      'apps/server/src/actors/media/access.ts',
      'apps/server/src/flow/posts/schedule/content.ts',
    ]);
  });

  it.each([
    ['free_since', 'free_since: sql`now()`'],
    ['kept_at', 'if (row.kept_at !== null) return;'],
    ['original_removed_at', 'original_removed_at: null'],
    ['workspace_media_settings', "trx.selectFrom('workspace_media_settings')"],
  ])('finds a file that judges the clearing by %s on its own', (_, source) => {
    const file = 'apps/server/src/flow/posts/draft/items.ts';
    expect(originalReaders(new Map([[file, source]]))).toEqual([file]);
  });
});
