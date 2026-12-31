import type { Actor, Database } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { Logger } from 'pino';
import { visitWorkspaces } from '../../../infrastructure/jobs/workspace-sweep.ts';
import {
  filesAfter,
  isExpected,
  type Listing,
  PAGE,
} from '../../../records/original-availability/listing.ts';

const SYSTEM: Actor = { kind: 'system' };

export class MediaFolderWrong extends Error {
  constructor() {
    super('the media folder is empty or the wrong one: none of the stored files is there');
    this.name = 'MediaFolderWrong';
  }
}

export interface FolderDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly logger: Logger;
}

const there = (store: MediaStore, key: string) => store.has(key).catch(() => false);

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

// The first file that is where it should be. Null when no row expects one, as on a new server.
async function firstThere(
  { db, store, logger }: FolderDeps,
  { task, signal }: Search,
): Promise<string | null> {
  let expected = false;
  let found: string | null = null;
  const search = async (workspaceId: string) => {
    for await (const key of expectedKeys(db, workspaceId)) {
      if (signal.aborted) return 'stop';
      expected = true;
      if (!(await there(store, key))) continue;
      found = key;
      return 'stop';
    }
    return undefined;
  };
  const failed = await visitWorkspaces({ db, logger }, { task, closed: 'visit' }, search);
  signal.throwIfAborted();
  if (found !== null) return found;
  if (failed > 0) throw new Error('the workspaces could not be read');
  if (expected) throw new MediaFolderWrong();
  return null;
}

// The store for one look. It doesn't call a file away while the last good one is gone too: then the disk is away, and
// marking every file from there on would say nothing about them.
export async function folderInPlace(deps: FolderDeps, search: Search): Promise<MediaStore> {
  const { store } = deps;
  let good = await firstThere(deps, search);
  return {
    ...store,
    async check(key, sha256, signal) {
      const seen = await store.check(key, sha256, signal);
      if (seen.state === 'good') good = key;
      if (seen.state === 'away' && good !== null && !(await there(store, good))) {
        throw new MediaFolderWrong();
      }
      return seen;
    },
  };
}
