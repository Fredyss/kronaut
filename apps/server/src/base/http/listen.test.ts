import { once } from 'node:events';
import { Agent, get as httpGet, type IncomingMessage, type Server } from 'node:http';
import { type AddressInfo, connect, type Socket } from 'node:net';
import { setTimeout } from 'node:timers/promises';
import { afterEach, describe, expect, it } from 'vitest';
import type { ListenLimits } from './limits.ts';
import { drain, listen } from './listen.ts';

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
    (request) => (new URL(request.url).pathname === '/m/endless' ? endless() : new Response(CHUNK)),
    0,
    limits,
  );
  return (server.address() as AddressInfo).port;
}

function send(port: number, path: string): Socket {
  const socket = connect(port, '127.0.0.1');
  sockets.push(socket);
  socket.on('error', () => undefined);
  socket.write(`GET ${path} HTTP/1.1\r\nHost: media.test\r\nConnection: close\r\n\r\n`);
  return socket;
}

async function get(port: number, path: string): Promise<{ socket: Socket; status: string }> {
  const socket = send(port, path);
  const [head] = (await once(socket, 'data')) as [Buffer];
  socket.pause();
  return { socket, status: head.toString('latin1').slice(9, 12) };
}

async function fetchStatus(agent: Agent, port: number, path: string): Promise<number | undefined> {
  const request = httpGet({ agent, port, host: '127.0.0.1', path });
  const [response] = (await once(request, 'response')) as [IncomingMessage];
  response.resume();
  await once(response, 'end');
  return response.statusCode;
}

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.destroy();
  if (server !== undefined) await drain(server);
  server = undefined;
});

const limits = { healthPath: '/', maxRunning: 1, maxWaiting: 1, waitMs: 30_000, stallMs: 60_000 };

describe('listen with limits', () => {
  it('lets the next request wait until a client leaves', async () => {
    const port = await start(limits);
    const first = await get(port, '/m/endless');
    const next = get(port, '/m/file');
    expect(await Promise.race([next, setTimeout(200, 'waiting')])).toBe('waiting');
    first.socket.destroy();
    expect((await next).status).toBe('200');
  });

  it('answers 503 once too many wait, and forgets a waiting client that left', async () => {
    const port = await start(limits);
    await get(port, '/m/endless');
    const waiting = send(port, '/m/file');
    await expect.poll(async () => (await get(port, '/m/file')).status).toBe('503');
    waiting.destroy();
    await setTimeout(100);
    const again = get(port, '/m/file');
    expect(await Promise.race([again, setTimeout(200, 'waiting')])).toBe('waiting');
  });

  it('gives the place of a client that stopped reading to the next one', async () => {
    const port = await start({ ...limits, stallMs: 1000 });
    await get(port, '/m/endless');
    await setTimeout(1500);
    expect((await get(port, '/m/file')).status).toBe('200');
  });

  it('answers 503 when the wait runs out', async () => {
    const port = await start({ ...limits, waitMs: 200 });
    await get(port, '/m/endless');
    expect((await get(port, '/m/file')).status).toBe('503');
  });

  it('keeps no place for requests sent behind a download whose client left', async () => {
    const port = await start({ ...limits, maxRunning: 5, maxWaiting: 0 });
    const socket = connect(port, '127.0.0.1');
    sockets.push(socket);
    socket.on('error', () => undefined);
    const request = (path: string) => `GET ${path} HTTP/1.1\r\nHost: media.test\r\n\r\n`;
    socket.write(request('/m/endless') + request('/m/endless').repeat(4));
    await setTimeout(200);
    socket.destroy();
    await setTimeout(200);
    for (let i = 0; i < 5; i += 1) {
      expect((await get(port, '/m/endless')).status).toBe('200');
    }
  });

  it.each(['/x/../m/file', '/./m/file', 'http://media.test/m/file'])(
    'counts %s too, which names the same file',
    async (path) => {
      const port = await start({ ...limits, maxWaiting: 0 });
      await get(port, '/m/endless');
      expect((await get(port, path)).status).toBe('503');
    },
  );

  it('answers the health check while every place is taken', async () => {
    const port = await start({ ...limits, maxWaiting: 0 });
    await get(port, '/m/endless');
    expect((await get(port, '/')).status).toBe('200');
  });

  it('never refuses a client that reuses its connections up to the limit', async () => {
    const port = await start({ ...limits, maxRunning: 8, maxWaiting: 8 });
    const agent = new Agent({ keepAlive: true, maxSockets: 8 });
    const statuses = await Promise.all(
      Array.from({ length: 200 }, () => fetchStatus(agent, port, '/m/file')),
    );
    agent.destroy();
    expect(new Set(statuses)).toEqual(new Set([200]));
  });
});
