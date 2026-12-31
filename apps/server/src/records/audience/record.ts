import { createHmac } from 'node:crypto';
import { type AudienceRead, type AudienceReply, shortenRuns, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import { coverageOf, missingFrom } from './covered.ts';
import { empty } from './empty.ts';

const TEXT_MAX = 10_000;
const NAME_MAX = 200;
// More than any language stacks on one letter, and few enough to stay near its line.
const MARKS_MAX = 10;
const CHUNK = 500;

export interface ReadOf {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly accountId: string;
  readonly recordKey: Buffer;
  readonly epoch: number;
  readonly now: Temporal.Instant;
}

interface Seen {
  readonly key: string;
  readonly comment: AudienceReply;
  readonly parentId: string | null;
  readonly epoch: number | null;
}

// A long run of marks is drawn over the rest of the page and takes quadratic time to normalize, so it is cut first.
function clean(text: string, max: number): string {
  const cut = text.replaceAll('\0', '').slice(0, max).toWellFormed();
  // Normalizing can make a text longer.
  return shortenRuns(cut, MARKS_MAX).normalize('NFC').slice(0, max).toWellFormed();
}

async function lockStored(trx: TenantDb, { workspaceId, destinationId }: ReadOf) {
  return await trx
    .selectFrom('audience_comments')
    .select(['id', 'remote_key', 'parent_id', 'written_at', 'emptied_at'])
    .where('workspace_id', '=', workspaceId)
    .where('destination_id', '=', destinationId)
    .orderBy('id')
    .forUpdate()
    .execute();
}

function rowOf({ key, comment, parentId, epoch }: Seen) {
  return {
    key,
    remote_id: comment.id,
    parent_id: parentId,
    own: comment.own,
    author_name: comment.authorName === undefined ? null : clean(comment.authorName, NAME_MAX),
    author_remote_id: comment.authorId ?? null,
    body: clean(comment.text, TEXT_MAX),
    written_at: comment.writtenAt.toString(),
    epoch,
  };
}

// A comment whose text changed is new again. One that a member removed stays empty, and comes back without an id.
async function store(
  trx: TenantDb,
  of: ReadOf,
  seen: readonly Seen[],
): Promise<Map<string, string>> {
  const at = toDate(of.now);
  const ids = new Map<string, string>();
  for (let start = 0; start < seen.length; start += CHUNK) {
    const rows = JSON.stringify(seen.slice(start, start + CHUNK).map(rowOf));
    const { rows: stored } = await sql<{ id: string; key: string }>`
      insert into audience_comments as c (workspace_id, destination_id, social_account_id, remote_key, remote_id,
        parent_id, own, author_name, author_remote_id, body, written_at, first_seen_at, seen_at, covered_epoch)
      select ${of.workspaceId}, ${of.destinationId}, ${of.accountId}, decode(r.key, 'hex'), r.remote_id,
             r.parent_id, r.own, r.author_name, r.author_remote_id, r.body, r.written_at, ${at}, ${at}, r.epoch
        from jsonb_to_recordset(${rows}::jsonb) as r (key text, remote_id text, parent_id uuid, own boolean,
             author_name text, author_remote_id text, body text, written_at timestamptz, epoch integer)
       order by r.key
      on conflict on constraint ux_audience_comment do update set
        remote_id = excluded.remote_id, parent_id = excluded.parent_id, own = excluded.own,
        author_name = excluded.author_name, author_remote_id = excluded.author_remote_id, body = excluded.body,
        written_at = excluded.written_at, seen_at = excluded.seen_at,
        covered_epoch = coalesce(excluded.covered_epoch, c.covered_epoch),
        version = c.version + (c.body is distinct from excluded.body)::integer,
        changed_at = case when c.body <> excluded.body then excluded.seen_at else c.changed_at end,
        done_at = case when c.body <> excluded.body then null else c.done_at end,
        done_by = case when c.body <> excluded.body then null else c.done_by end,
        emptied_at = null, emptied_reason = null
      where c.emptied_reason is distinct from 'removed'
      returning c.id, encode(c.remote_key, 'hex') as key
    `.execute(trx);
    for (const { id, key } of stored) ids.set(key, id);
  }
  return ids;
}

function unique(seen: readonly Seen[]): Seen[] {
  return [...new Map(seen.map((one) => [one.key, one])).values()];
}

// Stores what one read of a live post brought, and empties what it should have shown and didn't. The caller holds the
// post, the channel and the lease of the read.
export async function record(trx: TenantDb, of: ReadOf, read: AudienceRead): Promise<void> {
  const keyOf = (id: string) => createHmac('sha256', of.recordKey).update(id, 'utf8').digest('hex');
  const stored = await lockStored(trx, of);
  const ids = new Map(stored.map((row) => [row.remote_key.toString('hex'), row.id]));
  const coverage = coverageOf(read);
  const epochs = new Map(
    read.threads.map((thread) => [thread.id, coverage.thread(thread) ? of.epoch : null]),
  );
  const threads = read.threads.map((thread) => ({
    key: keyOf(thread.id),
    comment: thread,
    parentId: null,
    epoch: epochs.get(thread.id) ?? null,
  }));
  for (const [key, id] of await store(trx, of, unique(threads))) ids.set(key, id);
  const replies = read.threads.flatMap((thread) =>
    thread.replies.map((reply) => ({
      key: keyOf(reply.id),
      comment: reply,
      parentId: ids.get(keyOf(thread.id)) ?? null,
      epoch: epochs.get(thread.id) ?? null,
    })),
  );
  for (const [key, id] of await store(trx, of, unique(replies))) ids.set(key, id);

  const idsOf = (comments: readonly AudienceReply[]) =>
    new Set(comments.flatMap(({ id }) => ids.get(keyOf(id)) ?? []));
  const missing = missingFrom(
    read,
    stored
      .filter((row) => row.emptied_at === null)
      .map((row) => ({ id: row.id, parentId: row.parent_id, writtenAt: row.written_at })),
    {
      seen: idsOf([...read.threads, ...read.threads.flatMap(({ replies: own }) => own)]),
      cut: idsOf(read.threads.filter(({ moreReplies }) => moreReplies)),
    },
  );
  if (missing.length > 0) {
    await empty(trx, of.workspaceId, { by: 'comment', ids: missing }, 'gone');
  }
}
