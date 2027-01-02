import { isTesting } from './structure.ts';

const SERVER = 'apps/server/src';
const FOLDER = `${SERVER}/infrastructure/media-keys/media-folder.ts`;
const EXPORTS = `${SERVER}/actors/workspace-export/files.ts`;
const EXPORTS_DIR = `${SERVER}/base/config/exports-dir.ts`;
const CLI = `${SERVER}/actors/cli`;
// Makes stores on a folder that doesn't exist, to list the routes.
const API_LIST = `${SERVER}/openapi.ts`;

// However the path is put together: join(dataDir, 'media'), `${dataDir()}/media` or dataDir + "/media".
const inDataDir = (folder: string) => new RegExp(`\\bdataDir(?:\\([^)]*\\))?\\W{1,6}${folder}\\b`);

const MAY_NAME: readonly (readonly [RegExp, readonly string[]])[] = [
  [/\bcreateLocalStore\b/, [FOLDER, API_LIST]],
  [/\bcreateStaging\b/, [FOLDER, API_LIST]],
  [/\bopenObject\b/, [EXPORTS]],
  [/\bopenFolder\b/, [`${CLI}/media/files.ts`]],
  [/\bstoredFilesIn\b/, [`${CLI}/backup/`]],
  [inDataDir('media'), [FOLDER, `${CLI}/backup-command.ts`]],
  [inDataDir('exports'), [EXPORTS_DIR]],
  [/\bexportsDirIn\b/, [EXPORTS_DIR, FOLDER, EXPORTS]],
];

// Whoever finds a stored file without the store reads an encrypted one as it lies, or leaves a plain one behind
// (ADR-0124). Only the backup takes the files as they lie.
export function storedFileReaders(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(
      ([file, source]) =>
        !isTesting(file) &&
        MAY_NAME.some(
          ([name, places]) => name.test(source) && !places.some((place) => file.startsWith(place)),
        ),
    )
    .map(([file]) => file);
}
