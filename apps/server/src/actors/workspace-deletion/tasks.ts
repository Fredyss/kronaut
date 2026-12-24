import type { Task } from 'graphile-worker';
import type { Logger } from 'pino';
import * as z from 'zod';
import { type FinishDeps, finish } from '../../flow/workspace-deletion/finish.ts';
import { stopPosts } from '../../flow/workspace-deletion/stop.ts';

const PayloadSchema = z.object({ workspaceId: z.uuid() });

export interface DeletionTaskDeps extends FinishDeps {
  readonly logger: Logger;
}

export function stopPostsTask(deps: Pick<DeletionTaskDeps, 'db' | 'logger'>): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('workspace stop job payload is invalid');
      return;
    }
    await stopPosts(deps, parsed.data.workspaceId);
  };
}

export async function finishDeletions(deps: DeletionTaskDeps): Promise<string> {
  const counts = { deleted: 0, revoking: 0, not_due: 0, failed: 0 };
  for (const workspaceId of await deps.db.sweeps.deletableWorkspaces()) {
    try {
      counts[await finish(deps, workspaceId)]++;
    } catch (err) {
      counts.failed++;
      deps.logger.error({ err, workspaceId }, 'a workspace could not be deleted');
    }
  }
  const detail = JSON.stringify(counts);
  if (counts.failed > 0) throw new Error(detail);
  return detail;
}
