import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import { HttpError } from '../../../base/http/errors.ts';
import { type Answer, AnswerSchema } from '../answer.ts';
import type { Cost } from '../model/model.ts';
import { type Caller, RUNNING_MINUTES_MAX, refuseOverLimit } from './limits.ts';
import { correct, lockMonth, MICRO_USD, monthOf, reserve, spentIn } from './month.ts';

export const REPLAY_MINUTES_MAX = 15;
const WARN_SHARE = 0.8;

export interface RunKey extends Caller {
  readonly key: string;
  readonly hash: Buffer;
}

export interface Run extends Caller {
  readonly id: string;
  readonly reserved: number;
}

export type Begun = { readonly run: Run } | { readonly replay: Answer };

export type CapLevel = 'no_cap' | 'ok' | 'near' | 'reached';

export interface MonthStatus {
  readonly model: string;
  readonly month: string;
  readonly spentUsdMicros: number;
  readonly capUsdMicros: number | null;
  readonly level: CapLevel;
}

export interface Runs {
  find(trx: TenantDb, key: RunKey): Promise<Answer | null>;
  begin(trx: TenantDb, key: RunKey, most: number): Promise<Begun>;
  end(trx: TenantDb, run: Run, result: { answer: Answer; cost: Cost }): Promise<void>;
  monthStatus(trx: TenantDb): Promise<MonthStatus>;
}

export interface RunsDeps {
  readonly clock: () => Temporal.Instant;
  readonly model: string;
  readonly monthlyCapUsd: number | null;
  readonly logger: Logger;
}

function reused(): HttpError {
  return new HttpError(
    'idempotency_key_reused',
    'This Idempotency-Key was already used. Ask again with a new one.',
  );
}

async function findRun(trx: TenantDb, key: RunKey, now: Temporal.Instant): Promise<Answer | null> {
  const row = await trx
    .selectFrom('assistant_runs')
    .select(['request_hash', 'state', 'answer', 'created_at', 'ended_at'])
    .where('workspace_id', '=', key.workspaceId)
    .where('user_id', '=', key.userId)
    .where('idempotency_key', '=', key.key)
    .executeTakeFirst();
  if (row === undefined) return null;
  if (!Buffer.from(row.request_hash).equals(key.hash)) throw reused();
  const since = row.ended_at ?? row.created_at;
  const minutes = (now.epochMilliseconds - since.getTime()) / 60_000;
  if (row.state === 'running') {
    if (minutes > RUNNING_MINUTES_MAX) throw reused();
    throw new HttpError('conflict', 'A request with this Idempotency-Key is still in progress.');
  }
  if (minutes > REPLAY_MINUTES_MAX || row.answer === null) throw reused();
  return AnswerSchema.parse(row.answer);
}

interface NewRun {
  readonly month: Temporal.PlainDate;
  readonly most: number;
  readonly model: string;
  readonly now: Temporal.Instant;
}

async function insertRun(trx: TenantDb, key: RunKey, run: NewRun): Promise<string> {
  const { id } = await trx
    .insertInto('assistant_runs')
    .values({
      workspace_id: key.workspaceId,
      user_id: key.userId,
      idempotency_key: key.key,
      request_hash: key.hash,
      month: run.month.toString(),
      reserved_micro_usd: run.most,
      model: run.model,
      created_at: toDate(run.now),
    })
    .returning('id')
    .executeTakeFirstOrThrow();
  return id;
}

function levelOf(spent: number, cap: number | null): CapLevel {
  if (cap === null) return 'no_cap';
  if (spent >= cap) return 'reached';
  return spent > cap * WARN_SHARE ? 'near' : 'ok';
}

function finalCost(run: Run, cost: Cost): number {
  if (cost === 'nothing') return 0;
  return cost === 'unknown' ? run.reserved : cost.microUsd;
}

export function createRuns({ clock, model, monthlyCapUsd, logger }: RunsDeps): Runs {
  const cap = monthlyCapUsd === null ? null : monthlyCapUsd * MICRO_USD;
  const warned = new Set<string>();
  const warnOnce = (month: string, message: string) => {
    if (warned.has(`${month} ${message}`)) return;
    warned.add(`${month} ${message}`);
    logger.warn({ month, capUsd: monthlyCapUsd }, message);
  };

  return {
    find: (trx, key) => findRun(trx, key, clock()),

    async begin(trx, key, most) {
      const month = monthOf(clock());
      await lockMonth(trx, month);
      const now = clock();
      const replay = await findRun(trx, key, now);
      if (replay !== null) return { replay };
      await refuseOverLimit(trx, key, now);
      const spent = await reserve(trx, month, { amount: most, cap });
      if (spent === null) {
        warnOnce(month.toString(), 'the assistant refused a call: its monthly cap is reached');
        throw new HttpError('unprocessable', 'The assistant’s monthly spending cap is reached.', {
          details: [{ path: 'workspace', code: 'cap_reached' }],
        });
      }
      if (['near', 'reached'].includes(levelOf(spent, cap))) {
        warnOnce(month.toString(), 'the assistant has used over 80% of its monthly cap');
      }
      const id = await insertRun(trx, key, { month, most, model, now });
      return { run: { id, workspaceId: key.workspaceId, userId: key.userId, reserved: most } };
    },

    async end(trx, run, { answer, cost }) {
      const real = finalCost(run, cost);
      if (real > run.reserved) {
        logger.error({ run: run.id, reserved: run.reserved, real }, 'a call cost over its most');
      }
      const ended = await trx
        .updateTable('assistant_runs')
        .set({
          state: answer.status === 'proposed' ? 'done' : 'failed',
          answer: JSON.stringify(answer),
          cost_micro_usd: real,
          ended_at: toDate(clock()),
        })
        .where('workspace_id', '=', run.workspaceId)
        .where('id', '=', run.id)
        .where('state', '=', 'running')
        .returning('month')
        .executeTakeFirst();
      if (ended !== undefined && real !== run.reserved) {
        await correct(trx, ended.month, real - run.reserved);
      }
    },

    async monthStatus(trx) {
      const month = monthOf(clock());
      const spent = await spentIn(trx, month);
      return {
        model,
        month: month.toPlainYearMonth().toString(),
        spentUsdMicros: spent,
        capUsdMicros: cap,
        level: levelOf(spent, cap),
      };
    },
  };
}
