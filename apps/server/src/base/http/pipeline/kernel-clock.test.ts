import { randomBytes } from 'node:crypto';
import { defineRoute } from '@kronaut/contract';
import type { Database } from '@kronaut/db';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { expect, it } from 'vitest';
import * as z from 'zod';
import { authenticate } from '../../../identity/auth/authenticate.ts';
import { guardSession } from '../../../identity/auth/session-guard.ts';
import { bindRoute } from '../request.ts';
import { createHttpApp, deriveHttpKeys } from './kernel.ts';

const START = Temporal.Instant.from('2026-10-21T10:00:00Z');
const ARRIVED = START.add({ minutes: 4 });

const unusedDb: Database = {
  withTenant: () => Promise.reject(new Error('database not available in unit tests')),
  withActor: () => Promise.reject(new Error('database not available in unit tests')),
  sweeps: {} as Database['sweeps'],
  destroy: () => Promise.resolve(),
};

const clockRoute = defineRoute({
  id: 'probe.clock',
  method: 'POST',
  path: '/v1/probe/clock',
  auth: 'public',
  action: null,
  body: z.object({}),
  response: z.object({ now: z.string() }),
  summary: 'Clock',
});

it('gives a handler the time at which the body had arrived', async () => {
  let now = START;
  const app = createHttpApp(
    {
      db: unusedDb,
      keys: deriveHttpKeys(randomBytes(32)),
      logger: pino({ level: 'silent' }),
      clock: () => now,
      publicBaseUrl: 'https://kronaut.example.test',
      readiness: async () => true,
      authenticate,
      guardSession,
    },
    [bindRoute(clockRoute, async (_input, ctx) => ({ body: { now: ctx.now.toString() } }))],
  );
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        now = ARRIVED;
        controller.enqueue(new TextEncoder().encode('{}'));
        controller.close();
      },
    },
    { highWaterMark: 0 },
  );
  const init: RequestInit & { duplex: 'half' } = {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
    duplex: 'half',
  };
  const response = await app.request('/v1/probe/clock', init);
  expect(await response.json()).toEqual({ now: ARRIVED.toString() });
});
