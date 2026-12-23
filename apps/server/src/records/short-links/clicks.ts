import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import {
  type ClickScope,
  type DueLink,
  deferDue,
  deferLink,
  dueLinks,
  saveClicks,
} from './click-store.ts';
import { classifyShortenerFailure, type ShortenerError, ShortenerFailed } from './failure.ts';
import { type OpenDeps, openShortener } from './open.ts';
import type { Shortener } from './shortener.ts';
import { loadShortener } from './store.ts';

const TASK = 'short_link_clicks';
const LINKS_PER_RUN = 30;
const WORKSPACE_BUDGET_MS = 60_000;
const PAUSE_HOURS = 1;
const SYSTEM: Actor = { kind: 'system' };

export interface ClickDeps extends OpenDeps {
  readonly db: Database;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
  readonly budgetMs?: number;
}

type Counts = Record<'read' | 'postponed' | 'stopped' | 'failed', number>;

interface FailurePlan {
  readonly stops: boolean;
  readonly linkHours: number;
}

// A failure that may be one link's own never stops the run, and where a run does stop the failing link waits longest, so links that always fail can't keep the others unread.
const FAILURES: Readonly<Record<ShortenerError, FailurePlan>> = {
  unauthorized: { stops: true, linkHours: 24 },
  url_blocked: { stops: true, linkHours: 24 },
  rate_limited: { stops: true, linkHours: 2 },
  unavailable: { stops: false, linkHours: 6 },
  timed_out: { stops: false, linkHours: 6 },
  refused: { stops: false, linkHours: 24 },
  conflict: { stops: false, linkHours: 24 },
  invalid_response: { stops: false, linkHours: 24 },
};

interface Visit {
  readonly deps: ClickDeps;
  readonly counts: Counts;
  readonly workspaceId: string;
  readonly signal: AbortSignal;
}

function write(visit: Visit, run: (trx: TenantDb, scope: ClickScope) => Promise<void>) {
  const { deps, workspaceId } = visit;
  return deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    run(trx, { workspaceId, now: deps.now() }),
  );
}

async function stop(visit: Visit, reason: ShortenerError): Promise<void> {
  visit.counts.stopped++;
  visit.deps.logger.warn({ task: TASK, reason }, 'click reads for a workspace paused');
  await write(visit, (trx, scope) => deferDue(trx, scope, PAUSE_HOURS));
}

async function readLink(
  visit: Visit,
  shortener: Shortener,
  link: DueLink,
): Promise<number | ShortenerFailed> {
  try {
    return await shortener.readClicks(link.linkId);
  } catch (error) {
    return classifyShortenerFailure(error, visit.signal);
  }
}

async function readLinks(
  visit: Visit,
  shortener: Shortener,
  links: readonly DueLink[],
): Promise<void> {
  for (const link of links) {
    const result = await readLink(visit, shortener, link);
    if (!(result instanceof ShortenerFailed)) {
      await write(visit, (trx, scope) => saveClicks(trx, scope, link, result));
      visit.counts.read++;
      continue;
    }
    if (visit.signal.aborted) return;
    const { stops, linkHours } = FAILURES[result.kind];
    await write(visit, (trx, scope) => deferLink(trx, scope, link, linkHours));
    if (stops) return await stop(visit, result.kind);
    visit.counts.postponed++;
  }
}

async function visitWorkspace(deps: ClickDeps, counts: Counts, workspaceId: string) {
  const loaded = await deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    const stored = await loadShortener(trx, workspaceId);
    if (stored === null) return null;
    const links = await dueLinks(trx, { workspaceId, now: deps.now() }, LINKS_PER_RUN);
    return links.length === 0 ? null : { stored, links };
  });
  if (loaded === null) return;
  const signal = AbortSignal.timeout(deps.budgetMs ?? WORKSPACE_BUDGET_MS);
  const visit: Visit = { deps, counts, workspaceId, signal };
  const shortener = openShortener(deps, workspaceId, loaded.stored, signal);
  if (shortener === null) await stop(visit, 'unauthorized');
  else await readLinks(visit, shortener, loaded.links);
}

export async function pullClicks(deps: ClickDeps): Promise<string> {
  const counts: Counts = { read: 0, postponed: 0, stopped: 0, failed: 0 };
  return await sweepCron(deps, TASK, counts, (id) => visitWorkspace(deps, counts, id));
}
