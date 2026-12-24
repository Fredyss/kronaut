import { HttpError } from '../errors.ts';
import { createWaitingLines } from '../waiting-lines.ts';
import type { IdempotencySlot } from './idempotency.ts';

const MAX_WAITING_PER_KEY = 8;

export type SlotQueue = <T>(slot: IdempotencySlot, task: () => Promise<T>) => Promise<T>;

export function createSlotQueue(maxWaiting: number = MAX_WAITING_PER_KEY): SlotQueue {
  const lines = createWaitingLines({
    maxWaiting,
    refusal: () =>
      new HttpError('conflict', 'A request with this Idempotency-Key is still in progress.'),
  });
  return (slot, task) => lines(`${slot.workspaceId}/${slot.actorKey}/${slot.key}`, task);
}
