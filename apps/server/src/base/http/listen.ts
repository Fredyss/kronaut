import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { getRequestListener } from '@hono/node-server';
import type { Hono } from 'hono';
import { type ListenLimits, limited } from './limits.ts';

const DRAIN_MS = 10_000;

type Fetch = Hono['fetch'];

export function listen(fetch: Fetch, port: number, limits?: ListenLimits): Promise<Server> {
  return new Promise((resolve, reject) => {
    // Hono answers handler errors itself; a malformed response header can still reject, as before this wrapper.
    const answer = getRequestListener(fetch);
    const listener: RequestListener = (req, res) => void answer(req, res);
    const server = createServer(limits === undefined ? listener : limited(listener, limits));
    if (limits !== undefined) server.setTimeout(limits.stallMs);
    server.once('error', reject);
    server.listen(port, () => {
      server.off('error', reject);
      resolve(server);
    });
  });
}

// close() keeps serving a keep-alive socket that was mid-request for as long as its client reuses it
export function drain(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    const force = setTimeout(() => server.closeAllConnections(), DRAIN_MS);
    force.unref();
    server.close((err) => {
      clearTimeout(force);
      if (err) reject(err);
      else resolve();
    });
    server.closeIdleConnections();
  });
}

export interface StartedServer {
  readonly port: number | null;
  stop(): Promise<void>;
}

export function started(http: Server | null, stop: () => Promise<void>): StartedServer {
  let stopping: Promise<void> | null = null;
  return {
    port: http === null ? null : (http.address() as AddressInfo).port,
    stop: () => {
      stopping ??= stop();
      return stopping;
    },
  };
}
