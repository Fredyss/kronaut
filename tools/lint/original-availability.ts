import { isTesting } from './structure.ts';

const SERVER = 'apps/server/src';
const RECORDS = `${SERVER}/records/original-availability`;
export const ORIGINALS = `${RECORDS}/original.ts`;
const LOOK = [`${RECORDS}/listing.ts`, `${RECORDS}/clearing.ts`, `${RECORDS}/damaged-count.ts`];
const PUT_BACK = [
  `${SERVER}/actors/media/ingest.ts`,
  `${SERVER}/actors/media/video/process-finish.ts`,
];
const EXPORTED = `${SERVER}/actors/workspace-export/tables.ts`;
const MAY_NAME: Readonly<Record<string, ReadonlySet<string>>> = {
  original_purged_at: new Set([ORIGINALS, ...LOOK, ...PUT_BACK, EXPORTED]),
  damaged_at: new Set([
    ORIGINALS,
    ...LOOK,
    `${RECORDS}/stored-files.ts`,
    `${RECORDS}/thumbnail.ts`,
    ...PUT_BACK,
    EXPORTED,
    `${SERVER}/actors/workspace-export/content.ts`,
  ]),
};

// A place that decides on its own whether a file is still there is one that forgets a cleared video, or takes a mark
// for a fact although the file may be good again.
export function originalReaders(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(
      ([file, source]) =>
        !isTesting(file) &&
        Object.entries(MAY_NAME).some(
          ([column, files]) => source.includes(column) && !files.has(file),
        ),
    )
    .map(([file]) => file);
}
