import { Temporal } from 'temporal-polyfill';

const KEEP_DAILY = 7;
const KEEP_WEEKLY = 4;

const ARCHIVE = /^kronaut-(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z\.age$/;
const ARCHIVE_SUFFIX = '.age';
const LIST_SUFFIX = '.media';
const PARTIAL_SUFFIX = '.partial';
const MAX_AGE = { hours: 24 } as const;

interface Archive {
  readonly name: string;
  readonly at: Temporal.Instant;
}

export interface RotationPlan {
  readonly keep: readonly string[];
  readonly remove: readonly string[];
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, '0');
}

export function archiveName(at: Temporal.Instant): string {
  const t = at.toZonedDateTimeISO('UTC');
  const date = `${pad(t.year, 4)}${pad(t.month)}${pad(t.day)}`;
  return `kronaut-${date}T${pad(t.hour)}${pad(t.minute)}${pad(t.second)}Z.age`;
}

export function parseArchiveName(name: string): Temporal.Instant | null {
  const match = ARCHIVE.exec(name);
  if (match === null) return null;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  try {
    return Temporal.ZonedDateTime.from(
      { timeZone: 'UTC', year, month, day, hour, minute, second },
      { overflow: 'reject' },
    ).toInstant();
  } catch {
    return null;
  }
}

export function listNameOf(archive: string): string {
  return `${archive.slice(0, -ARCHIVE_SUFFIX.length)}${LIST_SUFFIX}`;
}

function archiveOfList(name: string): string | null {
  if (!name.endsWith(LIST_SUFFIX)) return null;
  const archive = `${name.slice(0, -LIST_SUFFIX.length)}${ARCHIVE_SUFFIX}`;
  return parseArchiveName(archive) === null ? null : archive;
}

// One from a wrong clock stays the newest for good, so those of the future come last.
export function listsNewestFirst(names: readonly string[], now: Temporal.Instant): string[] {
  const archives = archivesNewestFirst(names.flatMap((name) => archiveOfList(name) ?? []));
  const isPast = ({ at }: Archive) => Temporal.Instant.compare(at, now) <= 0;
  return [...archives.filter(isPast), ...archives.filter((archive) => !isPast(archive))].map(
    ({ name }) => listNameOf(name),
  );
}

export function madeAt(list: string): Temporal.Instant | null {
  const archive = archiveOfList(list);
  return archive === null ? null : parseArchiveName(archive);
}

function listsWithout(names: readonly string[], kept: ReadonlySet<string>): string[] {
  return names.filter((name) => {
    const archive = archiveOfList(name);
    return archive !== null && !kept.has(archive);
  });
}

function archivesNewestFirst(names: readonly string[]): Archive[] {
  return names
    .flatMap((name) => {
      const at = parseArchiveName(name);
      return at === null ? [] : [{ name, at }];
    })
    .sort((a, b) => Temporal.Instant.compare(b.at, a.at));
}

// A backup made by hand while a run is on has a date slightly ahead, so only more than a day counts.
export function fromFuture(names: readonly string[], now: Temporal.Instant): string[] {
  return archivesNewestFirst(names)
    .filter(({ at }) => olderThanMaxAge(now, at))
    .map(({ name }) => name);
}

function olderThanMaxAge(at: Temporal.Instant, now: Temporal.Instant): boolean {
  return Temporal.Instant.compare(at.add(MAX_AGE), now) < 0;
}

export function isPartialArchive(name: string): boolean {
  return (
    name.endsWith(PARTIAL_SUFFIX) &&
    parseArchiveName(name.slice(0, -PARTIAL_SUFFIX.length)) !== null
  );
}

function utcDay(at: Temporal.Instant): string {
  return at.toZonedDateTimeISO('UTC').toPlainDate().toString();
}

function isoWeek(at: Temporal.Instant): string {
  const t = at.toZonedDateTimeISO('UTC');
  return `${t.yearOfWeek}-W${t.weekOfYear}`;
}

function pickDaily(archives: readonly Archive[], kept: Set<string>): void {
  const days = new Set<string>();
  for (const archive of archives) {
    if (days.size === KEEP_DAILY) return;
    const day = utcDay(archive.at);
    if (days.has(day)) continue;
    days.add(day);
    kept.add(archive.name);
  }
}

function pickWeekly(archives: readonly Archive[], kept: Set<string>): void {
  const covered = new Set(
    archives.filter((archive) => kept.has(archive.name)).map((archive) => isoWeek(archive.at)),
  );
  let weekly = 0;
  for (const archive of archives) {
    if (weekly === KEEP_WEEKLY) return;
    const week = isoWeek(archive.at);
    if (kept.has(archive.name) || covered.has(week)) continue;
    covered.add(week);
    kept.add(archive.name);
    weekly++;
  }
}

export function planRotation(names: readonly string[]): RotationPlan {
  const archives = archivesNewestFirst(names);
  const kept = new Set<string>();
  pickDaily(archives, kept);
  pickWeekly(archives, kept);
  return {
    keep: archives.filter((archive) => kept.has(archive.name)).map((archive) => archive.name),
    remove: [
      ...archives.filter((archive) => !kept.has(archive.name)).map((archive) => archive.name),
      ...listsWithout(names, kept),
    ],
  };
}

export function needsCatchUp(names: readonly string[], now: Temporal.Instant): boolean {
  const newest = archivesNewestFirst(names)[0];
  return newest === undefined || olderThanMaxAge(newest.at, now);
}
