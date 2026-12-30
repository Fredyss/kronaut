import { parseArgs } from 'node:util';
import { decodePublicId, ID_PREFIXES, toDate } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import { OPERATOR_SOURCE } from '../../access/audit/write.ts';
import { deleteAfter } from '../../base/workspaces/open.ts';
import { close, DeletionRefused, undo } from '../../flow/workspace-deletion/deletion.ts';
import { deletionLogIn } from '../../infrastructure/deletion-log/log.ts';
import { dataDir, locale, messages, stderrLogger, withDatabase } from './context.ts';
import { type CliText, CommandError, UsageError } from './errors.ts';
import { moment } from './format.ts';

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const REFUSED = {
  export_running: (m) => m.workspace_export_running({}),
  no_owner: (m) => m.workspace_no_owner({}),
  too_late: (m) => m.workspace_undo_too_late({}),
} satisfies Partial<Record<DeletionRefused['reason'], CliText>>;

function workspaceIdOf(value: string): string {
  const lowered = value.toLowerCase();
  const id = UUID.test(lowered) ? lowered : decodePublicId('workspace', value);
  if (id !== null) return id;
  throw new UsageError((m) => m.workspace_id_invalid({ prefix: `${ID_PREFIXES.workspace}_` }));
}

interface Asked {
  readonly db: Database;
  readonly workspaceId: string;
  readonly yes: boolean;
}

async function namedWorkspace({ db, workspaceId }: Asked, open: boolean): Promise<string> {
  const row = await db.withTenant(workspaceId, { kind: 'cli' }, (trx) =>
    trx
      .selectFrom('workspaces')
      .select(['name', 'deletion_requested_at'])
      .where('id', '=', workspaceId)
      .executeTakeFirst(),
  );
  if (row === undefined || (row.deletion_requested_at === null) !== open) {
    throw new CommandError((m) => (open ? m.workspace_not_open({}) : m.workspace_not_closed({})));
  }
  return row.name;
}

async function translated<T>(open: boolean, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (!(err instanceof DeletionRefused)) throw err;
    const { reason } = err;
    if (Object.hasOwn(REFUSED, reason)) {
      throw new CommandError(REFUSED[reason as keyof typeof REFUSED]);
    }
    throw new CommandError((m) => (open ? m.workspace_not_open({}) : m.workspace_not_closed({})));
  }
}

const log = () => deletionLogIn(dataDir(), stderrLogger);

async function deleteWorkspace(asked: Asked): Promise<string> {
  const { db, workspaceId: id, yes } = asked;
  const name = await namedWorkspace(asked, true);
  if (!yes) {
    const at = deleteAfter(toDate(Temporal.Now.instant()));
    return messages.workspace_delete_plan({ name, id, date: moment(locale, at) });
  }
  const at = await translated(true, () =>
    close({ db, log: log() }, { workspaceId: id, name: null }, OPERATOR_SOURCE),
  );
  return messages.workspace_delete_done({ name, id, date: moment(locale, at) });
}

async function undoDeletion(asked: Asked): Promise<string> {
  const { db, workspaceId: id, yes } = asked;
  const name = await namedWorkspace(asked, false);
  if (!yes) return messages.workspace_undo_plan({ name, id });
  const { canceledPosts, evergreenPosts } = await translated(false, () =>
    undo({ db, log: log() }, id, OPERATOR_SOURCE),
  );
  return messages.workspace_undo_done({ name, posts: canceledPosts, evergreen: evergreenPosts });
}

export async function workspaceCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub !== 'delete' && sub !== 'undo-deletion') {
    throw new UsageError((m) => m.workspace_mode({}));
  }
  const { values, positionals } = parseArgs({
    args: rest,
    strict: true,
    allowPositionals: true,
    options: { yes: { type: 'boolean' } },
  });
  const [id, ...extra] = positionals;
  if (id === undefined || extra.length > 0) {
    throw new UsageError((m) => m.wrong_argument_count({}));
  }
  const workspaceId = workspaceIdOf(id);
  const run = sub === 'delete' ? deleteWorkspace : undoDeletion;
  const text = await withDatabase('KRONAUT_DATABASE_URL', (db) =>
    run({ db, workspaceId, yes: values.yes === true }),
  );
  process.stdout.write(`${text}\n`);
}
