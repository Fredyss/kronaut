import type { Actor, Database } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { isOpen } from '../../base/workspaces/open.ts';

const WORKSPACE_PAGE = 1000;
const SYSTEM: Actor = { kind: 'system' };

export interface JobDeps {
  readonly db: Database;
  readonly logger: Logger;
  readonly providers: ProviderRegistry;
  readonly now: () => Temporal.Instant;
}

export type SweepDeps = Pick<JobDeps, 'db' | 'logger'>;

export interface Walk {
  readonly task: string;
  readonly closed: 'skip' | 'visit';
}

export type Visit = (workspaceId: string) => Promise<'stop' | undefined> | Promise<void>;

// Returns how many workspaces failed. A caller throws when that is not 0, before it records anything as done.
export async function visitWorkspaces(
  { db, logger }: SweepDeps,
  { task, closed }: Walk,
  visit: Visit,
): Promise<number> {
  let failed = 0;
  let after: string | null = null;
  for (;;) {
    const page = await db.sweeps.workspaces(after, WORKSPACE_PAGE);
    for (const workspaceId of page) {
      try {
        const skipped =
          closed === 'skip' &&
          !(await db.withTenant(workspaceId, SYSTEM, (trx) => isOpen(trx, workspaceId)));
        if (!skipped && (await visit(workspaceId)) === 'stop') return failed;
      } catch (err) {
        failed++;
        logger.error({ err, task, workspaceId }, 'a workspace could not be swept');
      }
    }
    after = page.at(-1) ?? null;
    if (page.length < WORKSPACE_PAGE) return failed;
  }
}

export async function sweepCron(
  deps: SweepDeps,
  walk: Walk,
  counts: Record<string, number> & { failed: number },
  visit: Visit,
): Promise<string> {
  const failed = await visitWorkspaces(deps, walk, visit);
  counts.failed += failed;
  const detail = JSON.stringify(counts);
  if (counts.failed > 0) throw new Error(detail);
  return detail;
}
