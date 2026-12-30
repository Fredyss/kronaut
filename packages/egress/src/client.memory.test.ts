import { createServer } from 'node:http';
import {
  type AddressInfo,
  createServer as createSocketServer,
  type Server,
  type Socket,
} from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { Agent, type Dispatcher } from 'undici';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { createHttpClient } from './client.ts';
import { ORIGIN } from './testing.ts';

setFlagsFromString('--expose_gc');
const collectGarbage = runInNewContext('gc') as () => void;

const server = createServer((request, response) => {
  const status = Number(request.url?.slice(1));
  const headers = status === 204 ? {} : { 'content-length': '0' };
  request.resume().on('end', () => response.writeHead(status, headers).end());
});
let agent: Agent;

beforeEach(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  agent = new Agent();
});

afterEach(async () => {
  await agent.close();
  server.close();
});

function client(to: Server = server, timeoutMs = 30_000) {
  const { port } = to.address() as AddressInfo;
  const dispatcher = agent.compose(
    (dispatch) => (options, handler) =>
      dispatch({ ...options, origin: `http://127.0.0.1:${port}` }, handler),
  ) as Dispatcher;
  const policy = { maxResponseBytes: 1024, timeoutMs, maxRedirects: 0 };
  return createHttpClient({ ...policy, allowedHosts: ['api.example.com'] }, { dispatcher });
}

describe('a request whose empty answer nobody reads', () => {
  it.each([200, 204, 308])('lets go of what it sent after a %i', async (status) => {
    const http = client();
    const upload = async () => {
      const body = new Uint8Array(1_000_000);
      const response = await http.request(`${ORIGIN}/${status}`, { method: 'PUT', body });
      expect(response.status).toBe(status);
      return new WeakRef(body);
    };
    const sent = await upload();
    await sleep(20);
    collectGarbage();
    expect(sent.deref() === undefined).toBe(true);
  });

  it('reads as empty all the same', async () => {
    const response = await client().request(`${ORIGIN}/308`, { method: 'PUT', body: 'x' });
    await sleep(20);
    expect(await response.text()).toBe('');
  });
});

// Answers every request with a 205 that doesn't end, and then does what `after` says.
async function endless(after: (socket: Socket) => void | Promise<void>, timeoutMs?: number) {
  let sockets: Socket[] = [];
  const raw = createSocketServer((socket) => {
    sockets = [...sockets, socket];
    socket.on('error', () => undefined);
    socket.once('data', () => {
      socket.write('HTTP/1.1 205 Reset Content\r\ntransfer-encoding: chunked\r\n\r\n');
      void after(socket);
    });
  });
  await new Promise<void>((resolve) => raw.listen(0, '127.0.0.1', resolve));
  onTestFinished(() => {
    for (const socket of sockets) socket.destroy();
    raw.close();
  });
  const closed = () => vi.waitFor(() => expect(sockets[0]?.destroyed).toBe(true));
  return { http: client(raw, timeoutMs), closed };
}

describe('a server that sends bytes where none belong', () => {
  it.each([
    ['at once', 0],
    ['after a while', 50],
  ])('is cut off when it sends them %s', async (_, afterMs) => {
    let sent = 0;
    const chunk = Buffer.from(`10000\r\n${'x'.repeat(0x10000)}\r\n`);
    const { http, closed } = await endless(async (socket) => {
      await sleep(afterMs);
      const more = (): void => {
        if (socket.destroyed) return;
        sent += chunk.byteLength;
        socket.write(chunk, () => setImmediate(more));
      };
      more();
    });
    const response = await http.request(`${ORIGIN}/205`);
    expect(await response.text()).toBe('');
    await closed();
    expect(sent).toBeLessThan(20_000_000);
  });

  it('is cut off at the deadline when it never ends the answer', async () => {
    const { http, closed } = await endless(() => undefined, 200);
    await http.request(`${ORIGIN}/205`);
    await closed();
  });
});
