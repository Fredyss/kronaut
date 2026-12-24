import type { Actor, Database, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { type ClickScope, type DueLink, deferLink, dueLinks, saveClicks } from './click-store.ts';
import { classifyShortenerFailure, type ShortenerError, ShortenerFailed } from './failure.ts';
import { type OpenDeps, openShortener } from './open.ts';
import type { Shortener } from './shortener.ts';
import { loadShortener } from './store.ts';

const TASK = 'short_link_clicks';
const LINKS_PER_RUN = 30;
const WORKSPACE_BUDGET_MS = 30_000;
const SYSTEM: Actor = { kind: 'system' };

export interface ClickDeps extends OpenDeps {
  readonly db: Database;
  readonly logger: Logger;
  readonly now: () => Temporal.Instant;
  readonly budgetMs?: number;
}

type Counts = Record<'read' | 'postponed' | 'stopped' | 'failed', number>;

const POSTPONE_HOURS: Readonly<Record<ShortenerError, number>> = {
  unauthorized: 24,
  url_blocked: 24,
  rate_limited: 6,
  unavailable: 6,
  timed_out: 6,
  refused: 24,
  conflict: 24,
  invalid_response: 24,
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

function stop(visit: Visit, reason: ShortenerError): void {
  visit.counts.stopped++;
  visit.deps.logger.warn(
    { task: TASK, reason },
    'click reads for a workspace stopped for this run',
  );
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

type KeyState = 'accepted' | 'refused' | 'unknown';

// A shortener can forbid one link and serve the rest, so a refused link says nothing about the key.
function keyCheck(shortener: Shortener): () => Promise<KeyState> {
  let state: Promise<KeyState> | null = null;
  return () => {
    state ??= shortener.checkKey().then(
      () => 'accepted',
      (error) => (classifyShortenerFailure(error).kind === 'unauthorized' ? 'refused' : 'unknown'),
    );
    return state;
  };
}

// Only the failing link moves back. The rest keep their place, so whatever ends a run, the next one starts with links this one didn't read.
async function readLinks(
  visit: Visit,
  shortener: Shortener,
  links: readonly DueLink[],
): Promise<void> {
  const checkKey = keyCheck(shortener);
  for (const link of links) {
    const result = await readLink(visit, shortener, link);
    if (!(result instanceof ShortenerFailed)) {
      await write(visit, (trx, scope) => saveClicks(trx, scope, link, result));
      visit.counts.read++;
      continue;
    }
    const { kind } = result;
    const key = kind === 'unauthorized' ? await checkKey() : 'accepted';
    if (visit.signal.aborted) return;
    if (key === 'refused') return stop(visit, kind);
    await write(visit, (trx, scope) => deferLink(trx, scope, link, POSTPONE_HOURS[kind]));
    visit.counts.postponed++;
    if (key === 'unknown' || kind === 'rate_limited') return stop(visit, kind);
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
  if (shortener === null) stop(visit, 'unauthorized');
  else await readLinks(visit, shortener, loaded.links);
}

export async function pullClicks(deps: ClickDeps): Promise<string> {
  const counts: Counts = { read: 0, postponed: 0, stopped: 0, failed: 0 };
  return await sweepCron(deps, { task: TASK, closed: 'skip' }, counts, (id) =>
    visitWorkspace(deps, counts, id),
  );
}
