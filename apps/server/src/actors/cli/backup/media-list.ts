import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { isSealMark, isStorageKey } from '@kronaut/media';
import * as z from 'zod';
import { ArchiveError } from './archive.ts';

const LIST_FORMAT = 1;
const LINE_MAX = 4096;
const HASH = /^[0-9a-f]{64}$/;

const count = z.number().int().nonnegative();
const hash = z.string().regex(HASH);

const headSchema = z.strictObject({ format: z.literal(LIST_FORMAT), recipient: z.string() });
const copySchema = z.strictObject({
  key: z.string().refine(isStorageKey),
  bytes: count,
  mtimeMs: z.number(),
  name: hash,
  sealedBytes: count,
  sealedSha256: hash,
  mediaSeal: z.string().refine(isSealMark).optional(),
  recheck: z.literal(true).optional(),
  doubtful: z.literal(true).optional(),
});
const endSchema = z.strictObject({ files: count, sha256: hash });

// `name` says what is inside the copy, `sealedSha256` what the encrypted file looks like from outside. `mediaSeal` is the
// header of a stored file that is encrypted itself (ADR-0124). With `recheck` the next run reads the copy in full: it is
// known to be damaged, or replaces one and may not have got into place. A `doubtful` one may have been
// made of a file that was damaged itself, which nobody can see from outside once a file is encrypted.
export type MediaCopy = z.infer<typeof copySchema>;

export interface MediaList {
  readonly recipient: string;
  readonly copies: ReadonlyMap<string, MediaCopy>;
}

export function isCopyName(value: string): boolean {
  return HASH.test(value);
}

// The server can't open its own copies, so the name proves the content: a new backup key, or other bytes under the
// same storage key, give another name, and a copy made anew after damage takes the old one's place in every archive.
export function copyName(recipient: string, key: string, sha256: Uint8Array): string {
  return createHash('sha256')
    .update(`kronaut-media-copy/v1\n${recipient}\n${key}\n`)
    .update(sha256)
    .digest('hex');
}

const line = (value: object): string => `${JSON.stringify(value)}\n`;

// Sorted by key. The last line counts and hashes the others, because a list that lost a name would let the clean-up remove its copy.
export async function* formatMediaList(
  recipient: string,
  copies: AsyncIterable<MediaCopy>,
): AsyncGenerator<string> {
  const written = createHash('sha256');
  let files = 0;
  const head = line({ format: LIST_FORMAT, recipient });
  written.update(head);
  yield head;
  for await (const copy of copies) {
    const text = line(copy);
    written.update(text);
    files += 1;
    yield text;
  }
  yield line({ files, sha256: written.digest('hex') });
}

const invalid = () => new ArchiveError((m) => m.media_list_invalid({}));

async function* splitLines(source: AsyncIterable<Uint8Array | string>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let rest = '';
  for await (const chunk of source) {
    const parts = (
      rest + (typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true }))
    ).split('\n');
    rest = parts.pop() ?? '';
    if (rest.length > LINE_MAX) throw invalid();
    yield* parts;
  }
  if (rest !== '') throw invalid();
}

function parseLine<T>(schema: z.ZodType<T>, text: string): T | null {
  try {
    return schema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

// Which copies to keep in memory. The others are only checked.
type Wanted = (copy: MediaCopy, recipient: string) => boolean;

function listReader(isWanted: Wanted) {
  const copies = new Map<string, MediaCopy>();
  const seen = createHash('sha256');
  let recipient: string | undefined;
  let files = 0;
  let lastKey = '';
  let ended = false;

  const addBody = (text: string): void => {
    seen.update(`${text}\n`);
    if (recipient === undefined) {
      recipient = parseLine(headSchema, text)?.recipient;
      if (recipient === undefined) throw invalid();
      return;
    }
    const copy = parseLine(copySchema, text);
    if (copy === null || copy.key <= lastKey) throw invalid();
    lastKey = copy.key;
    files += 1;
    if (isWanted(copy, recipient)) copies.set(copy.key, copy);
  };

  return {
    add(text: string): void {
      if (ended) throw invalid();
      const end = parseLine(endSchema, text);
      if (end === null) {
        addBody(text);
        return;
      }
      if (end.files !== files || end.sha256 !== seen.digest('hex')) throw invalid();
      ended = true;
    },
    finish(): MediaList {
      if (recipient === undefined || !ended) throw invalid();
      return { recipient, copies };
    },
  };
}

export async function parseMediaList(
  source: AsyncIterable<Uint8Array | string>,
  isWanted: Wanted = () => true,
): Promise<MediaList> {
  const reader = listReader(isWanted);
  for await (const text of splitLines(source)) reader.add(text);
  return reader.finish();
}

export async function readMediaList(path: string, isWanted?: Wanted): Promise<MediaList> {
  return await parseMediaList(createReadStream(path), isWanted);
}
