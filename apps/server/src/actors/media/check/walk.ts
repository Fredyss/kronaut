import type { Actor, Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { CronTask } from '../../../infrastructure/jobs/cron-tasks.ts';
import type { FilePlace } from '../../../infrastructure/jobs/media-jobs.ts';
import {
  filesAfter,
  type ListedFile,
  type Listing,
  PAGE,
} from '../../../records/original-availability/listing.ts';
import { visitStored } from './folder.ts';

export interface FileWalk {
  readonly deps: { readonly db: Database; readonly logger: Logger };
  readonly task: CronTask;
  readonly only: Listing['only'];
  // False when the time is over.
  readonly handled: (file: ListedFile) => Promise<boolean>;
}

export interface Walked {
  // The last file that was handled before the time was over, or null at the end.
  readonly next: FilePlace | null;
  // The workspaces that could not be visited.
  readonly failed: number;
}

const SYSTEM: Actor = { kind: 'system' };

// The files of one workspace after a key. Gives the key after which the next run goes on, or null at the end.
export async function walkFiles(
  { deps, only, handled }: FileWalk,
  { workspaceId, key }: FilePlace,
  save: (key: string) => Promise<void> = async () => undefined,
): Promise<string | null> {
  let after = key;
  for (;;) {
    const listing = { workspaceId, after, only };
    const page = await deps.db.withTenant(workspaceId, SYSTEM, (trx) => filesAfter(trx, listing));
    for (const file of page) {
      if (!(await handled(file))) return after;
      after = file.key;
    }
    if (page.length < PAGE) return null;
    await save(after);
  }
}

// The files of all workspaces, from the first one or from where an earlier run stopped.
export async function walkWorkspaces(walk: FileWalk, from: FilePlace | null): Promise<Walked> {
  let next: FilePlace | null = null;
  const visits = { task: walk.task, closed: 'visit' } as const;
  const failed = await visitStored(walk.deps, visits, async (workspaceId) => {
    if (from !== null && workspaceId < from.workspaceId) return undefined;
    const key = await walkFiles(walk, {
      workspaceId,
      key: workspaceId === from?.workspaceId ? from.key : '',
    });
    if (key === null) return undefined;
    next = { workspaceId, key };
    return 'stop';
  });
  return { next, failed };
}
