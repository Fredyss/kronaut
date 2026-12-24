import type { HttpError } from './errors.ts';

export interface LineLimits {
  readonly maxWaiting: number;
  readonly refusal: () => HttpError;
}

export type WaitingLines = <T>(id: string, task: () => Promise<T>) => Promise<T>;

interface Line {
  last: Promise<void>;
  size: number;
}

export function createWaitingLines({ maxWaiting, refusal }: LineLimits): WaitingLines {
  const lines = new Map<string, Line>();
  return async (id, task) => {
    const line = lines.get(id) ?? { last: Promise.resolve(), size: 0 };
    if (line.size > maxWaiting) throw refusal();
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
