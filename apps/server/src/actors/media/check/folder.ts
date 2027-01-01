import { buffer } from 'node:stream/consumers';
import type { Actor, Database } from '@kronaut/db';
import { type MediaStore, SealedFileError } from '@kronaut/media';
import type { Logger } from 'pino';
import {
  type Visit,
  visitWorkspaces,
  type Walk,
} from '../../../infrastructure/jobs/workspace-sweep.ts';
import {
  filesAfter,
  isExpected,
  type Listing,
  PAGE,
} from '../../../records/original-availability/listing.ts';

const SYSTEM: Actor = { kind: 'system' };

const EMPTY = 'the media folder is empty or the wrong one: none of the stored files is there';
const UNREADABLE = 'none of the stored files can be read, although the media folder has them';

function codeOf(cause: unknown): string {
  return cause instanceof Error && 'code' in cause ? ` (${String(cause.code)})` : '';
}

// The folder has nothing to say about any file. With a cause, files are there and this is why the last one didn't open.
export class MediaFolderWrong extends Error {
  constructor(cause?: unknown) {
    super(cause === undefined ? EMPTY : `${UNREADABLE}${codeOf(cause)}`, { cause });
    this.name = 'MediaFolderWrong';
  }
}

export interface FolderDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly logger: Logger;
}

// Ends the whole walk when the media folder is gone, and not only the visit to one workspace.
export async function visitStored(
  deps: Pick<FolderDeps, 'db' | 'logger'>,
  walk: Walk,
  visit: Visit,
): Promise<number> {
  let wrong: MediaFolderWrong | undefined;
  const failed = await visitWorkspaces(deps, walk, async (workspaceId) => {
    try {
      return (await visit(workspaceId)) ?? undefined;
    } catch (err) {
      if (!(err instanceof MediaFolderWrong)) throw err;
      wrong = err;
      return 'stop';
    }
  });
  if (wrong !== undefined) throw wrong;
  return failed;
}

type Opened =
  { readonly state: 'read' | 'missing' } | { readonly state: 'shut'; readonly cause: unknown };

// A name in the folder proves nothing: the files can belong to somebody else, or the disk behind them can be broken.
async function opens(store: MediaStore, key: string): Promise<Opened> {
  try {
    const file = await store.open(key, { start: 0, end: 0 });
    if (file === null) return { state: 'missing' };
    await buffer(file.stream);
    return { state: 'read' };
  } catch (cause) {
    // Read well enough: the disk gave its bytes, and what they are is for the look at the file to say.
    return cause instanceof SealedFileError ? { state: 'read' } : { state: 'shut', cause };
  }
}

interface Search {
  readonly task: string;
  readonly signal: AbortSignal;
}

async function* expectedKeys(db: Database, workspaceId: string): AsyncGenerator<string> {
  let after: string | undefined = '';
  while (after !== undefined) {
    const listing: Listing = { workspaceId, after, only: 'all' };
    const page = await db.withTenant(workspaceId, SYSTEM, (trx) => filesAfter(trx, listing));
    for (const { key } of page.filter(isExpected)) yield key;
    after = page.length < PAGE ? undefined : page.at(-1)?.key;
  }
}

// The first file that is where it should be and can be read. Null when no row expects one, as on a new server.
async function firstRead(
  { db, store, logger }: FolderDeps,
  { task, signal }: Search,
): Promise<string | null> {
  let expected = false;
  let found: string | null = null;
  let shut: unknown;
  const search = async (workspaceId: string) => {
    for await (const key of expectedKeys(db, workspaceId)) {
      if (signal.aborted) return 'stop';
      expected = true;
      const opened = await opens(store, key);
      if (opened.state === 'shut') shut = opened.cause;
      if (opened.state !== 'read') continue;
      found = key;
      return 'stop';
    }
    return undefined;
  };
  const failed = await visitWorkspaces({ db, logger }, { task, closed: 'visit' }, search);
  signal.throwIfAborted();
  if (found !== null) return found;
  if (failed > 0) throw new Error('the workspaces could not be read');
  if (expected) throw new MediaFolderWrong(shut);
  return null;
}

// Whether a file that a row expects lies there, so the folder isn't the one of another server.
export async function isOwnFolder(deps: FolderDeps, search: Search): Promise<boolean> {
  return (await firstRead(deps, search)) !== null;
}

// The store for one look. It calls a file away only while another one can still be read. Otherwise the disk is away, and
// marking every file from there on would say nothing about them.
export async function folderInPlace(deps: FolderDeps, search: Search): Promise<MediaStore> {
  const { store } = deps;
  let proof = await firstRead(deps, search);
  const proven = async <T extends { readonly state: string }>(seen: T): Promise<T> => {
    if (seen.state !== 'away' || proof === null) return seen;
    if ((await opens(store, proof)).state !== 'read') proof = await firstRead(deps, search);
    return seen;
  };
  return {
    ...store,
    check: async (...given) => await proven(await store.check(...given)),
    renew: async (...given) => await proven(await store.renew(...given)),
  };
}
