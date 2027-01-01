import { isDiskFull } from '@kronaut/media';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import type { FilePlace } from '../../../infrastructure/jobs/media-jobs.ts';
import { isExpected, type ListedFile } from '../../../records/original-availability/listing.ts';
import { renewFile } from '../../../records/original-availability/renewing.ts';
import { type FolderDeps, folderInPlace, MediaFolderWrong } from '../check/folder.ts';
import { NO_ROOM } from '../check/look.ts';
import { walkWorkspaces } from '../check/walk.ts';

const task = CRON_TASKS.mediaEncrypt;

interface Run {
  readonly deps: FolderDeps;
  readonly signal: AbortSignal;
  readonly which: Which;
  readonly counts: Record<'files' | 'encrypted' | 'damaged' | 'away' | 'failed', number>;
  full: boolean;
}

// Every file, or those whose first bytes don't say that they are under the newest key: a file that can't be read has to
// be marked.
export type Which = 'all' | 'behind';

export interface EncryptResult {
  // Where the next run goes on, or null at the end.
  readonly next: FilePlace | null;
  // Why the change-over can't end with this run. It doesn't go on without room on the disk.
  readonly failed: string | null;
  readonly detail: string;
}

async function isDue({ which, deps }: Run, key: string): Promise<boolean> {
  return which === 'all' || (await deps.store.formAt(key)) !== 'newest';
}

// False when the time or the disk space is over. A file that fails doesn't keep the others from their turn.
async function handled(run: Run, file: ListedFile): Promise<boolean> {
  const { deps, signal, counts } = run;
  if (signal.aborted) return false;
  if (!isExpected(file)) return true;
  try {
    if (!(await isDue(run, file.key))) {
      counts.files += 1;
      return true;
    }
    const state = await renewFile(deps, file, signal);
    counts.files += 1;
    if (state !== 'current' && state !== 'left') counts[state] += 1;
    return true;
  } catch (err) {
    if (signal.aborted) return false;
    if (err instanceof MediaFolderWrong) throw err;
    const { workspaceId, kind, key } = file;
    deps.logger.error({ err, workspaceId, kind, key }, 'a stored file could not be encrypted');
    if (isDiskFull(err)) run.full = true;
    else counts.failed += 1;
    return !run.full;
  }
}

// Every original, thumbnail and logo that should be there, one after another. If none of them is there, the folder is
// the wrong one, and nothing is marked.
export async function encryptFiles(
  deps: FolderDeps,
  { from, which }: { readonly from: FilePlace | null; readonly which: Which },
  signal: AbortSignal,
): Promise<EncryptResult> {
  const counts = { files: 0, encrypted: 0, damaged: 0, away: 0, failed: 0 };
  const detail = () => JSON.stringify(counts);
  let store: FolderDeps['store'];
  try {
    store = await folderInPlace(deps, { task, signal });
  } catch (err) {
    if (!signal.aborted) throw err;
    return { next: from ?? { workspaceId: '', key: '' }, failed: null, detail: detail() };
  }
  const run: Run = { deps: { ...deps, store }, signal, which, counts, full: false };
  const walk = {
    deps,
    task,
    only: 'all',
    handled: (file: ListedFile) => handled(run, file),
  } as const;
  const { next, failed } = await walkWorkspaces(walk, from);
  counts.failed += failed;
  if (run.full) return { next: null, failed: `${NO_ROOM}: ${detail()}`, detail: detail() };
  return { next, failed: counts.failed > 0 ? detail() : null, detail: detail() };
}
