import { setTimeout as sleep } from 'node:timers/promises';
import { workerData } from 'node:worker_threads';
import { overSocket } from './socket-exchange.ts';
import { requestLine } from './wire.ts';

const { path, everyMs, misses } = workerData as {
  readonly path: string;
  readonly everyMs: number;
  readonly misses: number;
};
const PING_MS = 5_000;
const exchange = overSocket(path);

async function answered(): Promise<boolean> {
  const reply = await exchange(requestLine('ping', {}), Math.min(PING_MS, everyMs));
  return reply.kind === 'line' && reply.line.startsWith('{"kind":"answer"');
}

let missed = 0;
while (missed < misses) {
  await sleep(everyMs);
  missed = (await answered()) ? 0 : missed + 1;
}
// process.exit() ends only this thread, and the hung main thread would never run a signal handler.
process.kill(process.pid, 'SIGKILL');
