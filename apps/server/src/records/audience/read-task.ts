import { encodePublicId } from '@kronaut/core';
import type { Actor } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { BrokerAnswer } from '../../base/broker/actions.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { isOpen } from '../../base/workspaces/open.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type JobDeps, sweepCron } from '../../infrastructure/jobs/workspace-sweep.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { type ReadablePost, readablePosts } from './due.ts';
import { emptyUnseen } from './expire.ts';

const SYSTEM: Actor = { kind: 'system' };
// Counted per post, and a post takes at most four calls. Far below any network's limit, and apart from publishing.
const HOURLY = { capacity: 120, windowSeconds: 3600 };

export interface AudienceDeps extends JobDeps {
  readonly broker: BrokerClient;
}

type Outcome = BrokerAnswer<'audience.read'>['outcome'];

// The sweep starts every 15 minutes, so with this limit two never run at once and other jobs keep their place.
const RUN = { minutes: 10 };
// One post that can't be read doesn't hold back the others of its channel; a second one says it is the channel.
const MAX_FAILURES = 2;

// These say something about the channel, so its other posts wait as well.
const STOPS_CHANNEL: ReadonlySet<Outcome> = new Set(['rate_limited', 'reconnect']);

interface Counts extends Record<string, number> {
  read: number;
  stopped: number;
  failed: number;
  late: number;
}

interface Run {
  readonly counts: Counts;
  readonly until: Temporal.Instant;
}

function startRun(deps: AudienceDeps): Run {
  const counts = { read: 0, stopped: 0, failed: 0, late: 0 };
  return { counts, until: deps.now().add(RUN) };
}

const isOver = (deps: AudienceDeps, { until }: Run) =>
  Temporal.Instant.compare(deps.now(), until) >= 0;

async function mayRead(deps: AudienceDeps, workspaceId: string, accountId: string) {
  return await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    takeWindowQuota(trx, { key: `account:audience:${accountId}`, ...HOURLY }),
  );
}

// Whatever is thrown while one post is read is counted, so the next channel still has its turn.
async function readOne(
  deps: AudienceDeps,
  workspaceId: string,
  { destinationId, accountId }: ReadablePost,
  counts: Counts,
): Promise<Outcome> {
  try {
    const { outcome } = await askBroker(deps.broker, 'audience.read', {
      workspaceId,
      destinationId,
    });
    counts.read++;
    return outcome;
  } catch {
    counts.failed++;
    const channel = encodePublicId('socialAccount', accountId);
    deps.logger.error({ channel }, 'reading the comments under a post failed');
    return 'failed';
  }
}

async function readPosts(
  deps: AudienceDeps,
  workspaceId: string,
  posts: readonly ReadablePost[],
  run: Run,
): Promise<'stop' | undefined> {
  const { counts } = run;
  const stopped = new Set<string>();
  const failures = new Map<string, number>();
  for (const post of posts) {
    const { accountId } = post;
    if (stopped.has(accountId)) continue;
    if (isOver(deps, run)) {
      counts.late++;
      return 'stop';
    }
    if (await mayRead(deps, workspaceId, accountId)) {
      const outcome = await readOne(deps, workspaceId, post, counts);
      const failed = (failures.get(accountId) ?? 0) + (outcome === 'failed' ? 1 : 0);
      failures.set(accountId, failed);
      if (!STOPS_CHANNEL.has(outcome) && failed < MAX_FAILURES) continue;
    }
    stopped.add(accountId);
    counts.stopped++;
  }
  return undefined;
}

// What a restore brought back is emptied before anything is read.
async function readWorkspace(
  deps: AudienceDeps,
  workspaceId: string,
  run: Run,
  accountId?: string,
): Promise<'stop' | undefined> {
  await emptyUnseen(deps, workspaceId);
  const posts = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    readablePosts(trx, deps.providers, {
      workspaceId,
      now: deps.now(),
      ...(accountId === undefined ? {} : { accountId }),
    }),
  );
  return await readPosts(deps, workspaceId, posts, run);
}

export async function readAudiences(deps: AudienceDeps): Promise<string> {
  const { kind } = await deps.broker.call('ping', {});
  if (kind !== 'answer') return JSON.stringify({ broker: 'down' });
  const run = startRun(deps);
  const walk = { task: CRON_TASKS.audienceRead, closed: 'skip' } as const;
  return await sweepCron(deps, walk, run.counts, (workspaceId) =>
    readWorkspace(deps, workspaceId, run),
  );
}

const PayloadSchema = z.object({ workspaceId: z.uuid(), accountId: z.uuid() });

// Whatever is thrown here lands in graphile's last_error, so it never carries a message of its own.
export function audienceCheckTask(deps: AudienceDeps): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('audience check payload is invalid');
      return;
    }
    const { workspaceId, accountId } = parsed.data;
    const open = await deps.db.withTenant(workspaceId, SYSTEM, (trx) => isOpen(trx, workspaceId));
    if (!open) return;
    const run = startRun(deps);
    try {
      await readWorkspace(deps, workspaceId, run, accountId);
    } catch {
      run.counts.failed++;
    }
    if (run.counts.failed === 0) return;
    const channel = encodePublicId('socialAccount', accountId);
    deps.logger.error({ channel }, 'checking a channel for comments failed');
    throw new Error('checking a channel for comments failed');
  };
}
