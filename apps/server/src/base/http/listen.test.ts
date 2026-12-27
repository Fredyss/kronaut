import { once } from 'node:events';
import type { Server } from 'node:http';
import { type AddressInfo, connect, type Socket } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { drain, type ListenLimits, listen } from './listen.ts';

const CHUNK = new Uint8Array(64 * 1024);

let server: Server | undefined;
const sockets: Socket[] = [];

function endless(): Response {
  return new Response(
    new ReadableStream({
      pull(controller) {
        controller.enqueue(CHUNK);
      },
    }),
  );
}

async function start(limits?: ListenLimits): Promise<number> {
  server = await listen(
    (request) => (new URL(request.url).pathname === '/endless' ? endless() : new Response('ok')),
    0,
    limits,
  );
  return (server.address() as AddressInfo).port;
}

async function get(port: number, path: string): Promise<{ socket: Socket; status: string }> {
  const socket = connect(port, '127.0.0.1');
  sockets.push(socket);
  socket.on('error', () => undefined);
  socket.write(`GET ${path} HTTP/1.1\r\nHost: media.test\r\nConnection: close\r\n\r\n`);
  const [head] = (await once(socket, 'data')) as [Buffer];
  socket.pause();
  return { socket, status: head.toString('latin1').slice(9, 12) };
}

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.destroy();
  if (server !== undefined) await drain(server);
  server = undefined;
});

describe('listen with limits', () => {
  it('answers 503 past the limit and serves again once a client leaves', async () => {
    const port = await start({ maxRequests: 2, stallMs: 60_000 });
    const first = await get(port, '/endless');
    await get(port, '/endless');
    expect((await get(port, '/')).status).toBe('503');
    first.socket.destroy();
    await expect.poll(async () => (await get(port, '/')).status).toBe('200');
  });

  it('gives the place of a client that stopped reading to the next one', async () => {
    const port = await start({ maxRequests: 1, stallMs: 200 });
    expect((await get(port, '/endless')).status).toBe('200');
    expect((await get(port, '/')).status).toBe('503');
    await expect.poll(async () => (await get(port, '/')).status, { timeout: 4000 }).toBe('200');
  });

  it('counts a request that ended no longer', async () => {
    const port = await start({ maxRequests: 1, stallMs: 60_000 });
    for (let i = 0; i < 3; i += 1) {
      await expect.poll(async () => (await get(port, '/')).status).toBe('200');
    }
  });

  it('has no limit unless one is given', async () => {
    const port = await start();
    await get(port, '/endless');
    expect((await get(port, '/')).status).toBe('200');
  });
});
