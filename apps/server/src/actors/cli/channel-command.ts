import { randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';
import type { Database } from '@kronaut/db';
import { takesMetaCallbacks } from '../../base/providers/meta-callbacks.ts';
import { enqueueEmptyChannel } from '../../infrastructure/jobs/jobs.ts';
import { messages, withDatabase } from './context.ts';
import { CommandError, UsageError } from './errors.ts';
import { rowIdOf } from './row-id.ts';

const CLI = { kind: 'cli' } as const;

interface Asked {
  readonly workspaceId: string;
  readonly accountId: string;
  readonly yes: boolean;
}

async function providerOf(db: Database, { workspaceId, accountId }: Asked): Promise<string> {
  const channel = await db.withTenant(workspaceId, CLI, (trx) =>
    trx
      .selectFrom('social_accounts')
      .select('provider')
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', accountId)
      .executeTakeFirst(),
  );
  if (channel === undefined) throw new CommandError((m) => m.channel_none({}));
  const { provider } = channel;
  if (takesMetaCallbacks(provider)) return provider;
  throw new CommandError((m) => m.channel_not_of_meta({ provider }));
}

async function deleteChannelData(db: Database, asked: Asked): Promise<string> {
  const { workspaceId, accountId } = asked;
  const named = { id: accountId, provider: await providerOf(db, asked) };
  if (!asked.yes) return messages.channel_delete_plan(named);
  const job = { requestId: randomUUID(), workspaceId, accountId };
  await db.withActor(CLI, (trx) => enqueueEmptyChannel(trx, job));
  return messages.channel_delete_done(named);
}

export async function channelCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub !== 'delete-data') throw new UsageError((m) => m.channel_mode({}));
  const { values, positionals } = parseArgs({
    args: rest,
    strict: true,
    allowPositionals: true,
    options: { yes: { type: 'boolean' } },
  });
  const [workspace, channel, ...extra] = positionals;
  if (workspace === undefined || channel === undefined || extra.length > 0) {
    throw new UsageError((m) => m.wrong_argument_count({}));
  }
  const asked = {
    workspaceId: rowIdOf('workspace', workspace, (m, prefix) => m.workspace_id_invalid({ prefix })),
    accountId: rowIdOf('socialAccount', channel, (m, prefix) => m.channel_id_invalid({ prefix })),
    yes: values.yes === true,
  };
  const text = await withDatabase('KRONAUT_DATABASE_URL', (db) => deleteChannelData(db, asked));
  process.stdout.write(`${text}\n`);
}
