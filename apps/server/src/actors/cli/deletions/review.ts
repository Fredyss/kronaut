import type { Database } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { deleteAfter, isOpen } from '../../../base/workspaces/open.ts';
import type { LogHead } from '../../../infrastructure/deletion-log/log.ts';
import type {
  LoggedDeletion,
  LoggedErasure,
  LoggedWipe,
  ReadLogs,
} from '../../../infrastructure/deletion-log/read.ts';
import { isErasedAddress } from '../../../infrastructure/review-link/erased.ts';
import { type ChannelBack, channelsBack } from './channels.ts';

export interface Receipt {
  readonly kind: string;
  readonly id: string;
  readonly at: Temporal.Instant;
}

export interface ClosedWorkspace {
  readonly id: string;
  readonly deleteAfter: Temporal.Instant;
  // What the log says last: a restore closes a workspace again whose deletion was undone after the backup.
  readonly undo: 'undone' | 'unconfirmed' | null;
}

export interface BackAgain {
  readonly id: string;
  readonly was: 'deleted' | 'requested';
  readonly at: Temporal.Instant;
  readonly confirmed: boolean;
}

export interface ReviewerBack {
  readonly workspaceId: string;
  readonly address: string;
  readonly closed: boolean;
  readonly at: Temporal.Instant;
  readonly confirmed: boolean;
}

export interface DeletionsReview {
  readonly receipts: readonly Receipt[];
  readonly closed: readonly ClosedWorkspace[];
  readonly back: readonly BackAgain[];
  readonly channels: readonly ChannelBack[];
  readonly reviewers: readonly ReviewerBack[];
  readonly logIncomplete: boolean;
}

export interface ReviewDeps {
  readonly operator: Database;
  readonly app: Database;
}

const UNDO = 'workspace.deletion_undone';

function lastIndex(
  entries: readonly LoggedDeletion[],
  wanted: (entry: LoggedDeletion) => boolean,
): number {
  return entries.reduce((found, entry, index) => (wanted(entry) ? index : found), -1);
}

// Only a confirmed undo ends what came before it.
function sinceUndo(entries: readonly LoggedDeletion[]): readonly LoggedDeletion[] {
  return entries.slice(lastIndex(entries, ({ kind, confirmed }) => kind === UNDO && confirmed) + 1);
}

function undoState(entries: readonly LoggedDeletion[]): ClosedWorkspace['undo'] {
  const last = entries.at(-1);
  if (last?.kind !== UNDO) return null;
  return last.confirmed ? 'undone' : 'unconfirmed';
}

function expectedGone(id: string, entries: readonly LoggedDeletion[]): BackAgain | null {
  const open = sinceUndo(entries);
  const gone = open.filter(({ kind }) => kind !== UNDO);
  const last = gone.findLast(({ confirmed }) => confirmed) ?? gone.at(-1);
  if (last === undefined) return null;
  return {
    id,
    was: last.kind === 'workspace.deleted' ? 'deleted' : 'requested',
    at: Temporal.Instant.from(last.at),
    confirmed: last.confirmed && !open.some(({ kind }) => kind === UNDO),
  };
}

// A new log never looks complete: only the first one's id is stored, and one that an import made says so.
function incomplete(heads: readonly LogHead[], live: LogHead | null, stored: string | null) {
  if (stored !== null) return !heads.some(({ id }) => id === stored);
  return (live === null || live.afterImport) && heads.every((head) => head.id === live?.id);
}

async function fromOperator(db: Database, since: Temporal.Instant | null) {
  const from = since?.toString() ?? '-infinity';
  return await db.withActor({ kind: 'cli' }, async (trx) => {
    const receipts = await sql<{ kind: string; id: string; at: Date }>`
      select subject_kind as kind, subject_id as id, completed_at as at from deletion_receipts
       where completed_at >= ${from}::timestamptz order by completed_at, subject_kind desc`.execute(
      trx,
    );
    const pending = await sql<{ id: string; at: Date }>`
      select workspace_id as id, deletion_requested_at as at from list_pending_deletions()`.execute(
      trx,
    );
    const state = await sql<{ id: string | null }>`
      select deletion_log_id as id from instance_state`.execute(trx);
    return {
      receipts: receipts.rows,
      pending: pending.rows,
      logId: state.rows[0]?.id ?? null,
    };
  });
}

async function stillOpen(db: Database, workspaceId: string): Promise<boolean> {
  return await db.withTenant(workspaceId, { kind: 'cli' }, (trx) => isOpen(trx, workspaceId));
}

// The log holds no address, so the links that came back say which reviewer it was.
async function reviewersBack(db: Database, erasure: LoggedErasure): Promise<ReviewerBack[]> {
  const { workspaceId, reviewLinkIds, at, confirmed } = erasure;
  const rows = await db.withTenant(workspaceId, { kind: 'cli' }, (trx) =>
    trx
      .selectFrom('review_links')
      .select('invitee_email_normalized as address')
      .distinct()
      .where('workspace_id', '=', workspaceId)
      .where('id', 'in', reviewLinkIds)
      .orderBy('address')
      .execute(),
  );
  const closed = !(await stillOpen(db, workspaceId));
  return rows.flatMap(({ address }) =>
    address === null || isErasedAddress(address)
      ? []
      : [{ workspaceId, address, closed, at: Temporal.Instant.from(at), confirmed }],
  );
}

// Someone erased, invited and erased again since the backup is one person to erase.
function oncePerReviewer(found: readonly ReviewerBack[]): ReviewerBack[] {
  const groups = Map.groupBy(found, ({ workspaceId, address }) => `${workspaceId} ${address}`);
  return [...groups.values()].flatMap(
    (same) => same.findLast(({ confirmed }) => confirmed) ?? same.slice(-1),
  );
}

export async function reviewDeletions(
  { operator, app }: ReviewDeps,
  logs: ReadLogs & { readonly live: LogHead | null },
  since: Temporal.Instant | null,
): Promise<DeletionsReview> {
  const { receipts, pending, logId } = await fromOperator(operator, since);
  const deletions: LoggedDeletion[] = [];
  const reviewers: ReviewerBack[] = [];
  const wipes: LoggedWipe[] = [];
  for (const entry of logs.entries) {
    if (entry.kind === 'reviewer.erased') reviewers.push(...(await reviewersBack(app, entry)));
    else if (entry.kind === 'channel.data_deleted') wipes.push(entry);
    else deletions.push(entry);
  }
  const byWorkspace = Map.groupBy(deletions, ({ workspaceId }) => workspaceId);
  const back: BackAgain[] = [];
  for (const [id, entries] of byWorkspace) {
    const gone = expectedGone(id, entries);
    if (gone !== null && (await stillOpen(app, id))) back.push(gone);
  }
  return {
    receipts: receipts.map(({ kind, id, at }) => ({
      kind,
      id,
      at: Temporal.Instant.fromEpochMilliseconds(at.getTime()),
    })),
    closed: pending.map(({ id, at }) => ({
      id,
      deleteAfter: deleteAfter(at),
      undo: undoState(byWorkspace.get(id) ?? []),
    })),
    back,
    channels: await channelsBack(app, wipes),
    reviewers: oncePerReviewer(reviewers),
    logIncomplete: incomplete(logs.heads, logs.live, logId),
  };
}
