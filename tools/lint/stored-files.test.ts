import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { storedFileReaders } from './stored-files.ts';

describe('who opens a stored file', () => {
  it('is the store in packages/media alone', () => {
    const sources = serverSources(join(import.meta.dirname, '..', '..'));
    expect(sources.get('apps/server/src/infrastructure/media-keys/media-folder.ts')).toContain(
      "dataDir, 'media'",
    );
    expect(storedFileReaders(sources)).toEqual([]);
  });

  it.each([
    ['another store', 'const store = createLocalStore(dir, sealing);'],
    ['another place for uploads', 'const staging = createStaging(dir, sealing);'],
    ['one file', 'const opened = await openObject(path, sealing);'],
    ['the files as they lie', 'const files = storedFilesIn(dir);'],
    ['a whole folder of files', 'const opened = await openFolder({ from, to, keys });'],
    ['the media folder', "const file = join(config.dataDir, 'media', key.slice(0, 2), key);"],
    ['it in other quotes', 'const file = join(dataDir(), "media", key);'],
    ['it in a template', `const file = \`\${config.dataDir}/media/\${key}\`;`],
    ['it by adding', "const dir = config.dataDir + '/media';"],
    ['the exports', "const file = join(dataDir, 'exports', name);"],
    ['the exports by their name', 'const dir = exportsDirIn(dataDir);'],
  ])('finds a file that opens %s on its own', (_, source) => {
    const file = 'apps/server/src/actors/media/preview.ts';
    const sources = new Map([
      [file, source],
      ['apps/server/src/actors/media/preview.db.test.ts', source],
    ]);
    expect(storedFileReaders(sources)).toEqual([file]);
  });
});
