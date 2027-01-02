import { parseArgs } from 'node:util';
import { Temporal } from 'temporal-polyfill';
import { DELETIONS_FILE } from '../../../infrastructure/deletion-log/lines.ts';
import { deletionLogIn, type LogHead } from '../../../infrastructure/deletion-log/log.ts';
import { logExists, type ReadLogs, readLog } from '../../../infrastructure/deletion-log/read.ts';
import { dataDir, locale, messages, stderrLogger, withDatabase } from '../context.ts';
import { CommandError, UsageError } from '../errors.ts';
import { moment, section } from '../format.ts';
import { type DeletionsReview, reviewDeletions } from './review.ts';

type Logs = ReadLogs & { readonly live: LogHead | null };

const NOTHING: ReadLogs = { heads: [], entries: [], unreadable: [] };

async function readable(path: string): Promise<ReadLogs> {
  try {
    return await readLog([path]);
  } catch {
    throw new CommandError((m) => m.deletions_file_unreadable({ path }));
  }
}

async function readLogs(copy: string | undefined): Promise<Logs> {
  const { path } = deletionLogIn(dataDir(), stderrLogger);
  const live = (await logExists(path)) ? await readable(path) : NOTHING;
  const head = live.heads[0] ?? null;
  if (copy === undefined) return { ...live, live: head };
  await readable(copy);
  const paths = live === NOTHING ? [copy] : [copy, path];
  return { ...(await readLog(paths)), live: head };
}

function sinceOf(value: string | undefined): Temporal.Instant | null {
  if (value === undefined) return null;
  try {
    const day = Temporal.PlainDate.from(value, { overflow: 'reject' });
    return day.toZonedDateTime(Temporal.Now.timeZoneId()).toInstant();
  } catch {
    throw new UsageError((m) => m.deletions_since_invalid({}));
  }
}

function noted(line: string, note: string | null): string {
  return note === null ? line : `${line} (${note})`;
}

function undoNote(undo: DeletionsReview['closed'][number]['undo']): string | null {
  if (undo === null) return null;
  const undone = messages.deletions_undone({});
  return undo === 'undone' ? undone : `${undone}, ${messages.deletions_unconfirmed({})}`;
}

function backLine({ id, was, at, confirmed }: DeletionsReview['back'][number]): string {
  const values = { id, date: moment(locale, at) };
  const line =
    was === 'deleted'
      ? messages.deletions_back_deleted(values)
      : messages.deletions_back_requested(values);
  return noted(line, confirmed ? null : messages.deletions_unconfirmed({}));
}

function reviewerLine({
  workspaceId,
  address,
  closed,
  at,
  confirmed,
}: DeletionsReview['reviewers'][number]) {
  const line = messages.deletions_reviewer({ id: workspaceId, address, date: moment(locale, at) });
  const notes = [
    ...(confirmed ? [] : [messages.deletions_unconfirmed({})]),
    ...(closed ? [messages.deletions_reviewer_closed({})] : []),
  ];
  return noted(line, notes.length === 0 ? null : notes.join(', '));
}

function channelNote(old: boolean, reconnected: boolean): string | null {
  if (reconnected && old) return messages.deletions_channel_reconnected_old({});
  if (reconnected) return messages.deletions_channel_reconnected({});
  return old ? messages.deletions_channel_old({}) : null;
}

function channelLine({
  id,
  provider,
  workspaceId,
  at,
  old,
  reconnected,
}: DeletionsReview['channels'][number]): string {
  const line = messages.deletions_channel({ id, provider, workspaceId, date: moment(locale, at) });
  return noted(line, channelNote(old, reconnected));
}

// Reopening comes first: once an only owner is erased, nobody can open the workspace again.
function commands({ closed, back, channels }: DeletionsReview): string[] {
  const undone = closed.filter(({ undo }) => undo !== null);
  const command = (line: string, sure: boolean) =>
    sure ? line : `${line}  # ${messages.deletions_unconfirmed({})}`;
  return [
    ...undone.map(({ id, undo }) =>
      command(`kronaut workspace undo-deletion ${id}`, undo === 'undone'),
    ),
    ...back.map(({ id, confirmed }) => command(`kronaut workspace delete ${id}`, confirmed)),
    ...channels.map(({ workspaceId, id, old, reconnected }) =>
      command(`kronaut channel delete-data ${workspaceId} ${id}`, !old && !reconnected),
    ),
  ];
}

function report(review: DeletionsReview, { unreadable }: Logs): string {
  const { receipts, closed, back, channels, reviewers, logIncomplete } = review;
  const parts = [
    section(
      messages.deletions_receipts({}),
      receipts.map(({ kind, id, at }) => `${kind} ${id}, ${moment(locale, at)}`),
    ),
    section(
      messages.deletions_closed({}),
      closed.map(({ id, deleteAfter, undo }) =>
        noted(messages.deletions_after({ id, date: moment(locale, deleteAfter) }), undoNote(undo)),
      ),
    ),
    section(messages.deletions_back({}), back.map(backLine)),
  ];
  if (channels.length > 0) {
    parts.push(section(messages.deletions_channels({}), channels.map(channelLine)));
  }
  const repeat = commands(review);
  if (repeat.length > 0) parts.push(section(messages.deletions_repeat({}), repeat));
  if (reviewers.length > 0) {
    parts.push(section(messages.deletions_reviewers({}), reviewers.map(reviewerLine)));
  }
  if (unreadable.length > 0) {
    parts.push(unreadable.map((line) => messages.deletions_line_unreadable(line)).join('\n'));
  }
  if (logIncomplete) parts.push(messages.deletions_log_incomplete({ file: DELETIONS_FILE }));
  return parts.join('\n\n');
}

export async function deletionsCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub !== 'list') throw new UsageError((m) => m.deletions_mode({}));
  const { values } = parseArgs({
    args: rest,
    strict: true,
    allowPositionals: false,
    options: { since: { type: 'string' }, file: { type: 'string' } },
  });
  const since = sinceOf(values.since);
  const logs = await readLogs(values.file);
  const review = await withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (operator) =>
    withDatabase('KRONAUT_DATABASE_URL', (app) => reviewDeletions({ operator, app }, logs, since)),
  );
  process.stdout.write(`${report(review, logs)}\n`);
}
