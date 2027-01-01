import { isTesting } from './structure.ts';

const SERVER = 'apps/server/src';
const RECORDS = `${SERVER}/records/original-availability`;
export const ORIGINALS = `${RECORDS}/original.ts`;
const LISTING = `${RECORDS}/listing.ts`;
const LOOK = [LISTING, `${RECORDS}/clearing.ts`, `${RECORDS}/damaged-count.ts`];
const EXPORTED = `${SERVER}/actors/workspace-export/tables.ts`;
const HELD = `${RECORDS}/held.ts`;
const SHOWN = `${SERVER}/actors/media/dto.ts`;
const MAY_NAME: Readonly<Record<string, ReadonlySet<string>>> = {
  original_purged_at: new Set([ORIGINALS, ...LOOK, EXPORTED]),
  original_removed_at: new Set([ORIGINALS, `${RECORDS}/clearing.ts`, LISTING, EXPORTED]),
  damaged_at: new Set([
    ORIGINALS,
    ...LOOK,
    HELD,
    `${RECORDS}/stored-files.ts`,
    `${RECORDS}/thumbnail.ts`,
    EXPORTED,
    `${SERVER}/actors/workspace-export/content.ts`,
  ]),
  free_since: new Set([
    ORIGINALS,
    `${RECORDS}/wait.ts`,
    HELD,
    `${RECORDS}/stored-files.ts`,
    `${SERVER}/actors/media/clearing/visit.ts`,
    SHOWN,
    EXPORTED,
  ]),
  kept_at: new Set([HELD, `${SERVER}/actors/media/library/keep.ts`, SHOWN, EXPORTED]),
  workspace_media_settings: new Set([`${RECORDS}/clearing-settings.ts`, EXPORTED]),
};

// A place that decides on its own whether a file is still there is one that forgets a cleared video, or takes a mark
// for a fact although the file may be good again. One that judges a wait or the settings of the clearing on its own can
// have a video deleted that something needs.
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
