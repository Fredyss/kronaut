import { HttpError } from '../errors.ts';
import type { IdempotencySlot } from './idempotency.ts';

const MAX_WAITING_PER_KEY = 8;

export type SlotQueue = <T>(slot: IdempotencySlot, task: () => Promise<T>) => Promise<T>;

interface Line {
  last: Promise<void>;
  size: number;
}

export function createSlotQueue(maxWaiting: number = MAX_WAITING_PER_KEY): SlotQueue {
  const lines = new Map<string, Line>();
  return async (slot, task) => {
    const id = `${slot.workspaceId}/${slot.actorKey}/${slot.key}`;
    const line = lines.get(id) ?? { last: Promise.resolve(), size: 0 };
    if (line.size > maxWaiting) {
      throw new HttpError('conflict', 'A request with this Idempotency-Key is still in progress.');
    }
    line.size += 1;
    lines.set(id, line);
    const run = line.last.then(task);
    line.last = run.then(
      () => undefined,
      () => undefined,
    );
    try {
      return await run;
    } finally {
      line.size -= 1;
      if (line.size === 0) lines.delete(id);
    }
  };
}
