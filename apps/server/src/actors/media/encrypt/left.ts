import type { Actor } from '@kronaut/db';
import { graceOver } from '../../../base/workspaces/open.ts';
import { CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import { visitWorkspaces } from '../../../infrastructure/jobs/workspace-sweep.ts';
import type { Left } from '../../../infrastructure/media-keys/media-keys.ts';
import { isExpected } from '../../../records/original-availability/listing.ts';
import { renewFile } from '../../../records/original-availability/renewing.ts';
import type { FolderDeps } from '../check/folder.ts';
import { walkWorkspaces } from '../check/walk.ts';

const SYSTEM: Actor = { kind: 'system' };
const task = CRON_TASKS.mediaEncrypt;

// The files of a workspace whose 7 days are over are left to its final delete.
async function closedWorkspace(deps: FolderDeps): Promise<Left | null> {
  let left = false;
  const failed = await visitWorkspaces(deps, { task, closed: 'visit' }, async (workspaceId) => {
    const row = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      trx
        .selectFrom('workspaces')
        .select(graceOver().as('over'))
        .where('id', '=', workspaceId)
        .executeTakeFirst(),
    );
    if (row?.over !== true) return undefined;
    left = true;
    return 'stop';
  });
  if (failed > 0) return 'unread_workspace';
  return left ? 'closed_workspace' : null;
}

// One that went missing a short time ago can come back plain, for example with a disk.
async function missingFile(deps: FolderDeps, signal: AbortSignal): Promise<Left | null> {
  let left = false;
  const { failed } = await walkWorkspaces(
    {
      deps,
      task,
      only: 'lately',
      async handled(file) {
        if (!isExpected(file)) return true;
        left = (await renewFile(deps, file, signal)) === 'away';
        return !left;
      },
    },
    null,
  );
  if (failed > 0) return 'unread_workspace';
  return left ? 'missing_file' : null;
}

// Why the change-over isn't over yet, although every file had its turn. Null when nothing is left.
export async function whatIsLeft(
  deps: FolderDeps,
  holdsPlain: () => Promise<boolean>,
  signal: AbortSignal,
): Promise<Left | null> {
  const left = (await closedWorkspace(deps)) ?? (await missingFile(deps, signal));
  if (left !== null) return left;
  return (await holdsPlain()) ? 'temporary_file' : null;
}
