import { chmodSync, lstatSync, unlinkSync } from 'node:fs';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { type Dispatch, replyLine } from './dispatch.ts';
import { MAX_LINE_BYTES, NEWLINE } from './wire.ts';

const LINE_TIMEOUT_MS = 10_000;
const CLOSE_TIMEOUT_MS = 5_000;
// With at most 1 MiB held for each, full connections stay far below the container's memory limit.
const MAX_CONNECTIONS = 64;
const FIRST_BUFFER_BYTES = 4096;
const SOCKET_MODE = 0o600;

export interface BrokerListener {
  stop(): Promise<void>;
}

type FirstLine =
  | { readonly kind: 'line'; readonly line: string }
  | { readonly kind: 'too_large' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'none' };

function firstLineReader(): (chunk: Buffer) => FirstLine | null {
  let held = Buffer.allocUnsafe(FIRST_BUFFER_BYTES);
  let size = 0;
  return (chunk) => {
    const end = chunk.indexOf(NEWLINE);
    const part = end === -1 ? chunk : chunk.subarray(0, end);
    const needed = size + part.length;
    if (needed > MAX_LINE_BYTES) return { kind: 'too_large' };
    if (needed > held.length) {
      const larger = Buffer.allocUnsafe(
        Math.min(MAX_LINE_BYTES, Math.max(needed, held.length * 2)),
      );
      held.copy(larger, 0, 0, size);
      held = larger;
    }
    part.copy(held, size);
    size = needed;
    if (end === -1) return null;
    if (end !== chunk.length - 1) return { kind: 'invalid' };
    return { kind: 'line', line: held.toString('utf8', 0, size) };
  };
}

function readFirstLine(socket: Socket, stopping: AbortSignal): Promise<FirstLine> {
  return new Promise((resolve) => {
    const read = firstLineReader();
    const finish = (line: FirstLine): void => {
      clearTimeout(timer);
      stopping.removeEventListener('abort', none);
      socket.off('data', onData);
      // Whatever still comes is thrown away, so the caller can read its answer and 'close' is seen.
      socket.resume();
      resolve(line);
    };
    const none = (): void => finish({ kind: 'none' });
    const onData = (chunk: Buffer): void => {
      const line = read(chunk);
      if (line !== null) finish(line);
    };
    const timer = setTimeout(none, LINE_TIMEOUT_MS);
    stopping.addEventListener('abort', none, { once: true });
    socket.on('data', onData);
    socket.once('close', none);
  });
}

async function serve(socket: Socket, dispatch: Dispatch, stopping: AbortSignal): Promise<void> {
  const gone = new AbortController();
  socket.once('close', () => gone.abort());
  // A caller that hangs up is an ordinary end; 'close' follows and ends the action.
  socket.on('error', () => undefined);
  const read = await readFirstLine(socket, stopping);
  let reply: string;
  if (stopping.aborted || read.kind === 'none') reply = replyLine({ kind: 'not_started' });
  else if (read.kind === 'line') reply = await dispatch(read.line, gone.signal);
  else {
    const reason = read.kind === 'invalid' ? 'invalid_request' : read.kind;
    reply = replyLine({ kind: 'refused', reason });
  }
  if (socket.destroyed) return;
  socket.end(`${reply}\n`);
  setTimeout(() => socket.destroy(), CLOSE_TIMEOUT_MS).unref();
}

function answers(path: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const probe = connect({ path });
    probe.once('connect', () => {
      probe.destroy();
      resolve(true);
    });
    probe.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ECONNREFUSED' || err.code === 'ENOENT') resolve(false);
      else reject(err);
    });
  });
}

async function clearLeftover(path: string): Promise<void> {
  const found = lstatSync(path, { throwIfNoEntry: false });
  if (found === undefined) return;
  if (!found.isSocket()) throw new Error(`${path} exists and is not a socket`);
  if (await answers(path)) throw new Error(`another broker is listening on ${path}`);
  unlinkSync(path);
}

function bind(server: Server, path: string): Promise<void> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(path, () => {
      server.off('error', reject);
      resolve();
    });
  });
}

export async function listenOnSocket(path: string, dispatch: Dispatch): Promise<BrokerListener> {
  await clearLeftover(path);
  const stopping = new AbortController();
  const running = new Set<Promise<void>>();
  const server = createServer((socket) => {
    const served = serve(socket, dispatch, stopping.signal).finally(() => running.delete(served));
    running.add(served);
  });
  server.maxConnections = MAX_CONNECTIONS;
  await bind(server, path);
  chmodSync(path, SOCKET_MODE);
  return {
    async stop() {
      stopping.abort();
      const closed = new Promise<void>((resolve) => server.close(() => resolve()));
      await Promise.all(running);
      await closed;
    },
  };
}
