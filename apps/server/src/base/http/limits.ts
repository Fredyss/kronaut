import type { RequestListener, ServerResponse } from 'node:http';

export interface ListenLimits {
  readonly healthPath: string;
  readonly maxRunning: number;
  readonly maxWaiting: number;
  readonly waitMs: number;
  readonly stallMs: number;
}

function refuse(res: ServerResponse): void {
  res.writeHead(503, { 'Retry-After': '5' }).end();
}

export function limited(listener: RequestListener, limits: ListenLimits): RequestListener {
  let running = 0;
  const waiting = new Set<() => void>();
  const startNext = (): void => {
    const [next] = waiting;
    if (next !== undefined && running < limits.maxRunning) next();
  };
  return (req, res) => {
    const run = (): void => {
      running += 1;
      res.once('close', () => {
        running -= 1;
        startNext();
      });
      listener(req, res);
    };
    const wait = (): void => {
      const leave = (): void => {
        clearTimeout(deadline);
        waiting.delete(take);
        res.off('close', leave);
      };
      const take = (): void => {
        leave();
        run();
      };
      const deadline = setTimeout(() => {
        leave();
        refuse(res);
      }, limits.waitMs);
      waiting.add(take);
      res.once('close', leave);
    };
    if (req.url === limits.healthPath) listener(req, res);
    else if (running < limits.maxRunning) run();
    else if (waiting.size < limits.maxWaiting) wait();
    else refuse(res);
  };
}
