import type { Database } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import type { TenantTarget } from '../caller/bind.ts';
import type { Turns } from '../turns.ts';
import { type Execution, execute, type Outcome } from './execute.ts';
import {
  completeIdempotency,
  findReplay,
  IDEMPOTENCY_HEADER,
  type IdempotencySlot,
  idempotencyKey,
  type Replay,
  requestHash,
  reserveIdempotency,
} from './idempotency.ts';
import type { SlotQueue } from './slot-queue.ts';

export interface IdempotentRun {
  readonly db: Database;
  readonly slots: SlotQueue;
  readonly outsideCalls: Turns;
  readonly request: Request;
  readonly url: URL;
  readonly raw: Uint8Array;
  readonly target: TenantTarget | null;
  readonly now: Temporal.Instant;
  readonly idempotencyRetentionMs: number;
  readonly execution: Execution;
  // Set for a key or agent, whose rights are otherwise read only at the start of the request.
  readonly recheckKey: (() => Promise<void>) | null;
}

export type Settled =
  | { readonly replayed: true; readonly status: number; readonly body: unknown }
  | ({ readonly replayed: false } & Outcome);

export async function executeIdempotent(run: IdempotentRun): Promise<Settled> {
  const { request, url, target, execution } = run;
  const bound = execution.bound.route;
  const key = idempotencyKey(request.headers.get(IDEMPOTENCY_HEADER));
  if (target === null) {
    throw new Error(`route ${bound.id} reached idempotency without a workspace`);
  }
  const slot: IdempotencySlot = {
    workspaceId: target.workspaceId,
    actorKey: `${target.actor.kind}:${target.actor.id}`,
    key,
  };
  const hash = requestHash(bound.id, url.pathname, url.search.slice(1), run.raw);
  return await run.slots(slot, async () => {
    const prepared = await prepare(run, target, slot, hash);
    return 'kind' in prepared
      ? replayed(prepared)
      : await undoing(execution, () =>
          reserveAndRun({ ...run, execution: prepared }, target, slot, hash),
        );
  });
}

function replayed({ status, body }: Replay): Settled {
  return { replayed: true, status, body: body === null ? undefined : body };
}

async function prepare(
  { db, now, execution, outsideCalls, recheckKey }: IdempotentRun,
  target: TenantTarget,
  slot: IdempotencySlot,
  hash: Buffer,
): Promise<Execution | Replay> {
  const { bound, input, ctx } = execution;
  const ready = bound.prepare;
  if (ready === undefined || bound.preparesFor?.(input) === false) return execution;
  const stored = () =>
    db.withTenant(target.workspaceId, target.actor, (trx) => findReplay(trx, slot, hash, now));
  const replay = await stored();
  if (replay !== null) return replay;
  let finish: Awaited<ReturnType<typeof ready>>;
  try {
    finish = await outsideCalls(target.workspaceId, () => ready(input, ctx));
  } catch (err) {
    // Another process may have finished the same request meanwhile, which can be why this one failed.
    const late = await stored();
    if (late !== null) return late;
    throw err;
  }
  await recheckKey?.();
  return { ...execution, bound: { ...bound, handler: finish } };
}

async function undoing<T>({ state, logger }: Execution, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    for (const undo of state.undo) {
      await undo().catch((failed: unknown) => logger.error({ err: failed }, 'an undo failed'));
    }
    throw err;
  }
}

async function reserveAndRun(
  run: IdempotentRun,
  target: TenantTarget,
  slot: IdempotencySlot,
  hash: Buffer,
): Promise<Settled> {
  const { now, execution } = run;
  // One transaction: a failed write rolls the reservation back, and a concurrent retry of
  // the same key in another process waits on the key's row instead of seeing a half-finished request.
  return await run.db.withTenant(
    target.workspaceId,
    target.actor,
    async (trx): Promise<Settled> => {
      const reservation = await reserveIdempotency(trx, slot, hash, {
        now,
        retentionMs: run.idempotencyRetentionMs,
      });
      if (reservation.kind === 'replay') return replayed(reservation);
      execution.state.shared = trx;
      try {
        // Its slow work is over, so the caller is checked before anything else runs, a write that skips ctx.tenant too.
        if (execution.bound.prepare !== undefined)
          await execution.ctx.tenant(async () => undefined);
        const done = await execute(execution);
        await completeIdempotency(trx, slot, done.status, done.body);
        return { replayed: false, ...done };
      } finally {
        execution.state.shared = null;
      }
    },
  );
}
