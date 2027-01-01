import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { type AuditSource, writeResourceAudit } from '../../access/audit/write.ts';
import { holdMember } from '../../base/http/caller/bind-writer.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { SessionInfo } from '../../base/http/request.ts';
import { deleteAfter, GRACE_DAYS, lockToChange } from '../../base/workspaces/open.ts';
import type { DeletionLog } from '../../infrastructure/deletion-log/log.ts';
import {
  enqueueStopPosts,
  enqueueWorkspaceNotice,
} from '../../infrastructure/jobs/workspace-jobs.ts';
import { restartWaits } from '../../records/original-availability/wait.ts';
import { pauseFeeds, stopBatch } from './stop.ts';

export interface DeletionDeps {
  readonly db: Database;
  readonly log: DeletionLog;
}

export interface Closing {
  readonly workspaceId: string;
  // What the owner typed; the operator names the workspace by its id alone.
  readonly name: string | null;
}

export interface Undone {
  readonly canceledPosts: number;
  readonly evergreenPosts: number;
}

// A person comes with their session, which is read again under a lock. The operator has none.
export interface DeletionCaller extends AuditSource {
  readonly session?: Pick<SessionInfo, 'sessionId' | 'userId'>;
}

function actorOf({ principal }: AuditSource): Actor {
  return principal?.kind === 'user' ? { kind: 'user', id: principal.userId } : { kind: 'cli' };
}

const REFUSALS = {
  not_found: ['not_found', 'Workspace not found.'],
  other_name: ['unprocessable', 'The name does not match the workspace.'],
  export_running: ['conflict', 'An export of this workspace is still being made.'],
  no_owner: ['conflict', 'A workspace without an owner cannot be opened again.'],
  too_late: ['conflict', `The ${GRACE_DAYS} days to undo this deletion are over.`],
} as const;

export class DeletionRefused extends HttpError {
  readonly reason: keyof typeof REFUSALS;

  constructor(reason: keyof typeof REFUSALS) {
    const [code, message] = REFUSALS[reason];
    super(code, message);
    this.reason = reason;
  }
}

// Before the workspace row, in the order of every other write: a request that waits for a lock must not outlive its
// session.
async function holdCaller(trx: TenantDb, workspaceId: string, by: DeletionCaller): Promise<void> {
  if (by.principal?.kind === 'cli') return;
  if (by.session === undefined) throw new HttpError('unauthenticated', 'Sign in to continue.');
  await holdMember(trx, workspaceId, by.session);
}

// The route's own check may be older than this lock.
async function requireOwner(trx: TenantDb, workspaceId: string, actor: Actor): Promise<void> {
  if (actor.kind !== 'user') return;
  if (!(await ownersOf(trx, workspaceId)).includes(actor.id))
    throw new DeletionRefused('not_found');
}

async function ownersOf(trx: TenantDb, workspaceId: string): Promise<string[]> {
  const owners = await trx
    .selectFrom('memberships')
    .select('user_id')
    .where('workspace_id', '=', workspaceId)
    .where('role', '=', 'owner')
    .execute();
  return owners.map((owner) => owner.user_id);
}

async function refuseDuringExport(trx: TenantDb, workspaceId: string): Promise<void> {
  const running = await trx
    .selectFrom('workspace_exports')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('state', 'in', ['queued', 'running'])
    .executeTakeFirst();
  if (running !== undefined) {
    throw new DeletionRefused('export_running');
  }
}

async function pauseAll(trx: TenantDb, by: AuditSource, workspaceId: string): Promise<void> {
  for (const feedId of await pauseFeeds(trx, workspaceId)) {
    await writeResourceAudit(trx, by, {
      workspaceId,
      action: 'rss_feed.paused',
      resourceKind: 'rss_feed',
      resourceId: feedId,
      args: { reason: 'manual' },
    });
  }
}

async function recordChange(
  trx: TenantDb,
  by: AuditSource,
  workspaceId: string,
  action: 'workspace.deletion_requested' | 'workspace.deletion_undone',
): Promise<void> {
  const resource = { resourceKind: 'workspace', resourceId: workspaceId };
  await writeResourceAudit(trx, by, { workspaceId, action, ...resource, args: {} });
}

async function tellOwners(trx: TenantDb, workspaceId: string): Promise<void> {
  for (const userId of await ownersOf(trx, workspaceId)) {
    await enqueueWorkspaceNotice(trx, { workspaceId, userId, notice: 'deletion_requested' });
  }
}

export async function close(
  { db, log }: DeletionDeps,
  { workspaceId, name }: Closing,
  by: DeletionCaller,
): Promise<Temporal.Instant> {
  const actor = actorOf(by);
  return await log.logged((record) =>
    db.withTenant(workspaceId, actor, async (trx) => {
      await holdCaller(trx, workspaceId, by);
      const workspace = await lockToChange(trx, workspaceId);
      if (workspace === undefined || workspace.deletionRequestedAt !== null)
        throw new DeletionRefused('not_found');
      await requireOwner(trx, workspaceId, actor);
      if (name !== null && name !== workspace.name.normalize('NFC').trim()) {
        throw new DeletionRefused('other_name');
      }
      await refuseDuringExport(trx, workspaceId);
      const { requested } = await trx
        .updateTable('workspaces')
        .set({ deletion_requested_at: sql<Date>`now()` })
        .where('id', '=', workspaceId)
        .returning(sql<Date>`deletion_requested_at`.as('requested'))
        .executeTakeFirstOrThrow();
      await recordChange(trx, by, workspaceId, 'workspace.deletion_requested');
      await pauseAll(trx, by, workspaceId);
      await enqueueStopPosts(trx, workspaceId);
      await tellOwners(trx, workspaceId);
      await record({ kind: 'workspace.deletion_requested', workspaceId });
      return deleteAfter(requested);
    }),
  );
}

// A restore moves the date of the request, so only the audit row says when the posts began to stop.
function requestedAt(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('audit_events')
    .select((eb) => eb.fn.max('occurred_at').as('at'))
    .where('workspace_id', '=', workspaceId)
    .where('action', '=', 'workspace.deletion_requested');
}

async function countStopped(trx: TenantDb, workspaceId: string): Promise<Undone> {
  const stopped = trx
    .selectFrom('post_destinations as d')
    .where('d.workspace_id', '=', workspaceId)
    .where('d.state', '=', 'canceled')
    .where('d.state_reason', '=', 'workspace_deleted')
    .where('d.updated_at', '>=', requestedAt(trx, workspaceId));
  const posts = await stopped
    .select((eb) => eb.fn.count<string>('d.post_id').distinct().as('n'))
    .executeTakeFirstOrThrow();
  const evergreen = await stopped
    .innerJoin('evergreen_posts as e', (join) =>
      join.onRef('e.workspace_id', '=', 'd.workspace_id').onRef('e.post_id', '=', 'd.post_id'),
    )
    .where('e.state', '=', 'active')
    .select((eb) => eb.fn.count<string>('d.post_id').distinct().as('n'))
    .executeTakeFirstOrThrow();
  return { canceledPosts: Number(posts.n), evergreenPosts: Number(evergreen.n) };
}

// The database compares with its own clock, at the moment it holds the row.
async function reopen(trx: TenantDb, workspaceId: string): Promise<void> {
  if ((await ownersOf(trx, workspaceId)).length === 0) {
    throw new DeletionRefused('no_owner');
  }
  try {
    await trx
      .updateTable('workspaces')
      .set({ deletion_requested_at: null })
      .where('id', '=', workspaceId)
      .execute();
  } catch (err) {
    if ((err as { code?: unknown }).code !== 'KR001') throw err;
    throw new DeletionRefused('too_late');
  }
}

// Whatever the stop job has not reached is stopped here, so no old plan comes back to life.
export async function undo(
  { db, log }: DeletionDeps,
  workspaceId: string,
  by: DeletionCaller,
): Promise<Undone> {
  const actor = actorOf(by);
  return await log.logged((record) =>
    db.withTenant(workspaceId, actor, async (trx) => {
      await holdCaller(trx, workspaceId, by);
      const workspace = await lockToChange(trx, workspaceId);
      if (workspace === undefined || workspace.deletionRequestedAt === null) {
        throw new DeletionRefused('not_found');
      }
      await requireOwner(trx, workspaceId, actor);
      while (await stopBatch(trx, workspaceId));
      await pauseAll(trx, by, workspaceId);
      const undone = await countStopped(trx, workspaceId);
      await reopen(trx, workspaceId);
      // Nobody could download or keep a video while the workspace was closed.
      await restartWaits(trx, workspaceId);
      await recordChange(trx, by, workspaceId, 'workspace.deletion_undone');
      await record({ kind: 'workspace.deletion_undone', workspaceId });
      return undone;
    }),
  );
}
