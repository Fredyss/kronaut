import {
  existsSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { connect, createServer, type Server, type Socket } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pino } from 'pino';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBrokerClient, inProcess } from './client.ts';
import { type BrokerHandlers, createDispatch } from './dispatch.ts';
import { type BrokerListener, listenOnSocket } from './listener.ts';
import { overSocket } from './socket-exchange.ts';
import { MAX_LINE_BYTES } from './wire.ts';

const logs: string[] = [];
const logger = pino({ level: 'debug' }, { write: (line: string) => logs.push(line) });
const PING = '{"action":"ping","input":{}}';
const invalid = { kind: 'refused', reason: 'invalid_request' };

let dir: string;
let path: string;
let listener: BrokerListener | null;
let raw: Server | null;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'kb-'));
  path = join(dir, 'broker.sock');
  listener = null;
  raw = null;
  logs.length = 0;
});

afterEach(async () => {
  await listener?.stop();
  raw?.close();
  rmSync(dir, { recursive: true, force: true });
});

const answers: BrokerHandlers['ping'] = async () => ({ version: '1' });

async function start(ping: BrokerHandlers['ping'] = answers): Promise<void> {
  listener = await listenOnSocket(path, createDispatch({ ping }, logger));
}

function send(text: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let got = '';
    const socket = connect({ path }, () => socket.write(text));
    socket.on('data', (chunk) => {
      got += chunk.toString('utf8');
    });
    socket.once('end', () => {
      socket.destroy();
      resolve(JSON.parse(got));
    });
    socket.once('error', reject);
  });
}

function fakeBroker(onLine: (reply: (text: string) => void, hangUp: () => void) => void) {
  return new Promise<void>((resolve) => {
    raw = createServer((socket) => {
      socket.on('error', () => undefined);
      socket.once('data', () =>
        onLine(
          (text) => socket.write(text),
          () => socket.destroy(),
        ),
      );
    });
    raw.listen(path, resolve);
  });
}

const client = () => createBrokerClient(overSocket(path));

describe('the broker over its socket', () => {
  it('answers a ping, the same as in one process', async () => {
    await start();
    const expected = { kind: 'answer', answer: { version: '1' } };
    expect(await client().call('ping', {})).toEqual(expected);
    const local = createBrokerClient(inProcess(createDispatch({ ping: answers }, logger)));
    expect(await local.call('ping', {})).toEqual(expected);
  });

  it.each([
    ['an unknown action', '{"action":"steal","input":{}}\n', 'unknown_action'],
    ['an inherited name', '{"action":"toString","input":{}}\n', 'unknown_action'],
    ['an unknown input field', '{"action":"ping","input":{"a":1}}\n', 'invalid_request'],
    ['an unknown field', '{"action":"ping","input":{},"as":"x"}\n', 'invalid_request'],
    ['no JSON', 'GET / HTTP/1.1\r\n', 'invalid_request'],
    ['a second line', `${PING}\n${PING}\n`, 'invalid_request'],
    ['a line over 1 MiB', `${'x'.repeat(MAX_LINE_BYTES + 1)}\n`, 'too_large'],
    [
      'deep nesting',
      `{"action":"ping","input":${'['.repeat(40)}${']'.repeat(40)}}\n`,
      'invalid_request',
    ],
    ['an endless line', 'x'.repeat(MAX_LINE_BYTES + 1), 'too_large'],
  ])('refuses %s and does nothing', async (_name, text, reason) => {
    const ping = vi.fn(answers);
    await start(ping);
    expect(await send(text)).toEqual({ kind: 'refused', reason });
    expect(ping).not.toHaveBeenCalled();
  });

  it('reads a line of exactly 1 MiB', async () => {
    await start();
    const pad = ' '.repeat(MAX_LINE_BYTES - PING.length);
    expect(await send(`${PING}${pad}\n`)).toMatchObject({ kind: 'answer' });
  });

  it('reads brackets inside a text as text', async () => {
    await start();
    const text = `"\\"${'['.repeat(40)}"`;
    const line = `{"action":${text},"input":{}}`;
    expect(await send(`${line}\n`)).toEqual({ kind: 'refused', reason: 'unknown_action' });
  });

  it('reads a request that comes in many small pieces', async () => {
    await start();
    const line = `${PING}${' '.repeat(9_000)}\n`;
    const reply = new Promise<string>((resolve) => {
      const socket = connect({ path });
      socket.once('data', (chunk) => resolve(chunk.toString('utf8')));
      void (async () => {
        for (let at = 0; at < line.length; at += 500) {
          socket.write(line.slice(at, at + 500));
          await new Promise((next) => setImmediate(next));
        }
      })();
    });
    expect(JSON.parse(await reply)).toMatchObject({ kind: 'answer' });
  });

  it('turns callers away once 64 are connected, and serves again when they leave', async () => {
    await start();
    const held = await Promise.all(
      Array.from(
        { length: 64 },
        () =>
          new Promise<Socket>((resolve) => {
            const socket = connect({ path }, () => resolve(socket));
          }),
      ),
    );
    expect(await client().call('ping', {})).toEqual({ kind: 'unknown' });
    for (const socket of held) socket.destroy();
    await vi.waitFor(async () =>
      expect(await client().call('ping', {})).toMatchObject({ kind: 'answer' }),
    );
  });

  it('answers unknown when the action fails, and logs no message', async () => {
    await start(() => Promise.reject(new Error('token=hunter2')));
    expect(await client().call('ping', {})).toEqual({ kind: 'unknown' });
    expect(logs.join('')).toContain('broker action failed');
    expect(logs.join('')).not.toContain('hunter2');
  });

  it('answers unknown when the answer has a field it should not have', async () => {
    await start(async () => ({ version: '1', secret: 's' }));
    expect(await client().call('ping', {})).toEqual({ kind: 'unknown' });
  });

  it('ends an action whose caller hangs up', async () => {
    let ended: () => void = () => undefined;
    const aborted = new Promise<void>((resolve) => {
      ended = resolve;
    });
    await start((_input, signal) => {
      signal.addEventListener('abort', ended);
      return new Promise(() => undefined);
    });
    expect(await overSocket(path)(PING, 200)).toEqual({ kind: 'unknown' });
    await aborted;
  });

  it('ends an action at its deadline', async () => {
    await start(() => new Promise(() => undefined));
    expect(await send(`${PING}\n`)).toEqual({ kind: 'unknown' });
  }, 10_000);
});

describe('the client', () => {
  it('says not started when nothing listens', async () => {
    expect(await client().call('ping', {})).toEqual({ kind: 'not_started' });
  });

  it('says unknown at the deadline when the broker accepts and never answers', async () => {
    await fakeBroker(() => undefined);
    expect(await overSocket(path)(PING, 200)).toEqual({ kind: 'unknown' });
  });

  it.each([
    ['cut off', '{"kind":"answer"'],
    ['no JSON', 'nonsense\n'],
    ['another shape', '{"kind":"answer","answer":{"version":1}}\n'],
    ['too long', 'x'.repeat(MAX_LINE_BYTES + 1)],
    [
      'too long, with an end',
      `${' '.repeat(MAX_LINE_BYTES)}{"kind":"answer","answer":{"version":"1"}}\n`,
    ],
  ])('says unknown when the answer is %s', async (_name, text) => {
    await fakeBroker((reply, hangUp) => {
      reply(text);
      if (!text.endsWith('\n')) setTimeout(hangUp, 50);
    });
    expect(await client().call('ping', {})).toEqual({ kind: 'unknown' });
  });
});

describe('the socket file', () => {
  it('is for its owner alone and goes away on stop', async () => {
    await start();
    expect(lstatSync(path).mode & 0o777).toBe(0o600);
    await listener?.stop();
    expect(existsSync(path)).toBe(false);
  });

  it('refuses to replace anything but a socket', async () => {
    writeFileSync(path, 'mine');
    await expect(start()).rejects.toThrow('is not a socket');
    expect(readFileSync(path, 'utf8')).toBe('mine');
    rmSync(path);
    const target = join(dir, 'target');
    symlinkSync(target, path);
    await expect(start()).rejects.toThrow('is not a socket');
    expect(existsSync(target)).toBe(false);
  });

  it('refuses to take over from a broker that still listens', async () => {
    await start();
    await expect(listenOnSocket(path, createDispatch({ ping: answers }, logger))).rejects.toThrow(
      'another broker is listening',
    );
    expect(await client().call('ping', {})).toMatchObject({ kind: 'answer' });
  });
});

describe('stopping', () => {
  it('finishes a running action and tells a waiting caller that nothing started', async () => {
    let finish: () => void = () => undefined;
    const running = new Promise<void>((started) => {
      void start(
        () =>
          new Promise((resolve) => {
            finish = () => resolve({ version: '1' });
            started();
          }),
      ).then(() => {
        first = client().call('ping', {});
      });
    });
    let first: Promise<unknown> = Promise.resolve();
    await running;
    const waiting = send('');
    await vi.waitFor(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));
    const stopped = listener?.stop();
    expect(await waiting).toEqual({ kind: 'not_started' });
    expect(await client().call('ping', {})).toEqual({ kind: 'not_started' });
    finish();
    expect(await first).toMatchObject({ kind: 'answer' });
    await stopped;
  });
});

describe('a request the dispatcher cannot read', () => {
  it.each(['null', '[]', '"ping"', '{}'])('refuses %s', async (line) => {
    const dispatch = createDispatch({ ping: answers }, logger);
    expect(JSON.parse(await dispatch(line, new AbortController().signal))).toEqual(invalid);
  });
});
