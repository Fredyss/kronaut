import type { Actor, TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stopWrites } from '../../base/http/caller/write-lock.ts';
import { type MediaDb, startMediaDb } from './testing/db.ts';
import { pngFixture } from './testing.ts';

const PROBE_MS = 2_000;
const SYSTEM: Actor = { kind: 'system' };

const gate = vi.hoisted(() => {
  let open: () => void = () => undefined;
  let closed: Promise<void> | null = null;
  let waiting = 0;
  return {
    close() {
      closed = new Promise((resolve) => {
        open = resolve;
      });
    },
    open() {
      closed = null;
      open();
    },
    async wait() {
      waiting++;
      await closed;
      waiting--;
    },
    waiting: () => waiting,
  };
});

vi.mock('@kronaut/media', async (original) => {
  const media = await original<typeof import('@kronaut/media')>();
  const reencodeImage: typeof media.reencodeImage = async (bytes, format) => {
    await gate.wait();
    return await media.reencodeImage(bytes, format);
  };
  return { ...media, reencodeImage };
});

let test: TestDatabase;
let fx: MediaDb;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'upload-load');
});

afterEach(() => gate.open());

afterAll(async () => {
  await fx?.stop();
  await test?.stop();
});

function upload(width: number, key: string): Promise<Response> {
  const dataBase64 = Buffer.from(pngFixture({ width, height: 3 })).toString('base64');
  return fx.call(fx.a, 'POST', 'media', { body: { dataBase64 }, key });
}

async function databaseAnswers(
  ask: (trx: TenantDb) => Promise<unknown> = (trx) =>
    trx.selectNoFrom((eb) => eb.lit(1).as('one')).execute(),
): Promise<boolean> {
  const answered = fx.db.withActor(SYSTEM, ask).then(() => true);
  const late = new Promise<boolean>((resolve) => setTimeout(resolve, PROBE_MS, false));
  return await Promise.race([answered, late]);
}

async function heldUploads(requests: readonly Promise<Response>[], refused: number) {
  let settled = 0;
  for (const request of requests) void request.then(() => settled++);
  await vi.waitFor(() => expect(settled).toBe(refused), { timeout: 10_000 });
  const free = await databaseAnswers();
  gate.open();
  const responses = await Promise.all(requests);
  return { free, responses, statuses: responses.map((response) => response.status).sort() };
}

describe('many uploads at once', () => {
  it('are refused past the limit and leave other requests unaffected', async () => {
    gate.close();
    const requests = Array.from({ length: 12 }, (_, i) => upload(10 + i, `load-each-${i}`));
    const { free, responses, statuses } = await heldUploads(requests, 10);
    expect(free).toBe(true);
    expect(statuses).toEqual([201, 201, ...Array(10).fill(503)]);
    const refused = responses.findIndex((response) => response.status === 503);
    expect(responses[refused]?.headers.get('retry-after')).toBe('5');
    const again = await upload(10 + refused, `load-each-${refused}`);
    expect(again.status).toBe(201);
    expect(again.headers.get('idempotent-replayed')).toBeNull();
  });

  it('with one key run once, replay to those waiting and refuse the rest', async () => {
    gate.close();
    const requests = Array.from({ length: 12 }, () => upload(40, 'load-same-key'));
    const { free, responses, statuses } = await heldUploads(requests, 3);
    expect(free).toBe(true);
    expect(statuses).toEqual([...Array(9).fill(201), 409, 409, 409]);
    const replayed = responses.filter((r) => r.headers.get('idempotent-replayed') === 'true');
    expect(replayed).toHaveLength(8);
  });

  it('hold up no sign-out while an image is converted', async () => {
    gate.close();
    const asked = upload(41, 'load-sign-out');
    await vi.waitFor(() => expect(gate.waiting()).toBe(1), { timeout: 10_000 });
    expect(await databaseAnswers((trx) => stopWrites(trx, fx.a.userId))).toBe(true);
    gate.open();
    expect((await asked).status).toBe(201);
  });
});
