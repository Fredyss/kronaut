import type { Actor, Database } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import type { Logger } from 'pino';
import * as z from 'zod';
import { DATA_DELETED } from '../../access/channels/retention-rules.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { DeletionLog } from '../../infrastructure/deletion-log/log.ts';
import { enqueueEmptiedLog, JOBS, LOST_ANSWER_SECONDS } from '../../infrastructure/jobs/jobs.ts';
import { visitWorkspaces } from '../../infrastructure/jobs/workspace-sweep.ts';

const SYSTEM: Actor = { kind: 'system' };

const LogPayload = z.object({ requestId: z.uuid() });
const EmptyPayload = z.object({ requestId: z.uuid(), workspaceId: z.uuid(), accountId: z.uuid() });

export interface LogDeps {
  readonly db: Database;
  readonly log: DeletionLog;
  readonly logger: Logger;
}

export interface EmptyDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
}

async function emptiedBy(db: Database, workspaceId: string, requestId: string) {
  return await db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['resource_id as id', 'occurred_at as at'])
      .where('workspace_id', '=', workspaceId)
      .where('correlation_id', '=', requestId)
      .where('action', '=', DATA_DELETED)
      .orderBy('occurred_at')
      .orderBy('resource_id')
      .execute(),
  );
}

// A run that failed halfway writes some lines twice; whoever reads the log counts each channel once.
export async function logEmptied({ db, log, logger }: LogDeps, requestId: string): Promise<void> {
  const walk = { task: JOBS.emptiedLog, closed: 'visit' } as const;
  const failed = await visitWorkspaces({ db, logger }, walk, async (workspaceId) => {
    const emptied = await emptiedBy(db, workspaceId, requestId);
    const last = emptied.at(-1);
    if (last === undefined) return;
    const channelIds = emptied.flatMap(({ id }) => (id === null ? [] : [id]));
    const deletedAt = last.at.toISOString();
    await log.note({ kind: DATA_DELETED, workspaceId, requestId, deletedAt, channelIds });
  });
  if (failed > 0) throw new Error(`the deletion log lacks the lines of ${failed} workspaces`);
}

export async function emptyChannel(
  { db, broker }: EmptyDeps,
  channel: z.output<typeof EmptyPayload>,
): Promise<void> {
  const queueLog = (delaySeconds: number) =>
    db.withActor(SYSTEM, (trx) => enqueueEmptiedLog(trx, channel.requestId, delaySeconds));
  try {
    await askBroker(broker, 'meta.empty_channel', channel);
  } catch (error) {
    await queueLog(LOST_ANSWER_SECONDS);
    throw error;
  }
  await queueLog(0);
}

export function emptiedLogTask(deps: LogDeps): Task {
  return async (payload) => {
    await logEmptied(deps, LogPayload.parse(payload).requestId);
  };
}

export function emptyChannelTask(deps: EmptyDeps): Task {
  return async (payload) => {
    await emptyChannel(deps, EmptyPayload.parse(payload));
  };
}
