import { HttpError } from './errors.ts';

const RETRY_AFTER_SECONDS = 5;

export interface TurnLimits {
  readonly total: number;
  readonly perWorkspace: number;
}

export type Turns = <T>(workspaceId: string, task: () => Promise<T>) => Promise<T>;

export function createTurns({ total, perWorkspace }: TurnLimits): Turns {
  const running = new Map<string, number>();
  let all = 0;
  return async (workspaceId, task) => {
    const own = running.get(workspaceId) ?? 0;
    if (all >= total || own >= perWorkspace) {
      throw new HttpError(
        'unavailable',
        'Too many requests of this kind are being processed; try again shortly.',
        {
          retryAfterSeconds: RETRY_AFTER_SECONDS,
        },
      );
    }
    all += 1;
    running.set(workspaceId, own + 1);
    try {
      return await task();
    } finally {
      all -= 1;
      const left = (running.get(workspaceId) ?? 1) - 1;
      if (left === 0) running.delete(workspaceId);
      else running.set(workspaceId, left);
    }
  };
}
