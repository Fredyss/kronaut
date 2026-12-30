import { isTesting } from './structure.ts';

const SERVER = 'apps/server/src';
export const ORIGINALS = `${SERVER}/records/original-availability/original.ts`;
const MAY_NAME = new Set([
  ORIGINALS,
  `${SERVER}/actors/media/ingest.ts`,
  `${SERVER}/actors/media/video/process-finish.ts`,
  `${SERVER}/actors/workspace-export/tables.ts`,
]);

// A place that decides on its own whether a file is still there is one that forgets a cleared video.
export function originalReaders(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file, source]) => source.includes('original_purged_at') && !isTesting(file))
    .filter(([file]) => !MAY_NAME.has(file))
    .map(([file]) => file);
}
