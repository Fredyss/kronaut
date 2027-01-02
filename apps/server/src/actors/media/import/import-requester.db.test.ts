import { createDatabase, type Database, type TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import type { Auth } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import { pauseGrants } from '../../../testing/restore.ts';
import { type MediaDb, type MediaGrant, stagingUnder, startMediaDb } from '../testing/db.ts';
import {
  importDeps,
  importRow,
  LINK,
  type ScriptedHttp,
  type Started,
  scriptedHttp,
  startImport,
} from '../testing/import.ts';
import { pngFixture } from '../testing.ts';
import { runMediaImport } from './import.ts';

let test: TestDatabase;
let fx: MediaDb;
let owner: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'import-requester', { staging: stagingUnder });
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
});

afterAll(async () => {
  await owner?.destroy();
  await fx?.stop();
  await test?.stop();
});

const change = (run: (trx: TenantDb) => Promise<unknown>) => owner.withActor({ kind: 'cli' }, run);

const endGrant = (id: string, column: 'revoked_at' | 'expires_at') =>
  change((trx) =>
    trx
      .updateTable('access_grants')
      .set({ [column]: sql<Date>`now() - interval '1 second'` })
      .where('id', '=', id)
      .execute(),
  );

const setRole = (userId: string) =>
  change((trx) =>
    trx.updateTable('memberships').set({ role: 'viewer' }).where('user_id', '=', userId).execute(),
  );

const remove = (userId: string) =>
  change((trx) => trx.deleteFrom('memberships').where('user_id', '=', userId).execute());

const closeWorkspace = (closed: boolean) =>
  change((trx) =>
    trx
      .updateTable('workspaces')
      .set({ deletion_requested_at: closed ? sql<Date>`now()` : null })
      .where('id', '=', fx.a.workspaceId)
      .execute(),
  );

afterEach(() => closeWorkspace(false));

const newKey = (userId = fx.a.userId) =>
  fx.grant({ ...fx.a, userId }, ['media:write', 'media:read']);

let members = 0;

async function newMember(): Promise<{ readonly id: string; readonly auth: Auth }> {
  members++;
  const auth = await fx.member(fx.a, `member-${members}`, 'editor');
  const { job } = await startImport(fx, fx.a, { auth });
  const id = (await importRow(fx.db, job))?.requested_by_user_id ?? null;
  if (id === null) throw new Error('the import names no member');
  return { id, auth };
}

const run = (http: ScriptedHttp, { job }: Started) =>
  runMediaImport(importDeps(fx, http, pino({ level: 'silent' })), job);

async function importAfter(auth: Auth, happens: () => Promise<unknown>) {
  const started = await startImport(fx, fx.a, { auth });
  await happens();
  const http = scriptedHttp({ status: 404 });
  const outcome = await run(http, started);
  return { outcome, urls: http.urls, row: await importRow(fx.db, started.job) };
}

const STALLED = {
  outcome: 'failed',
  urls: [],
  row: expect.objectContaining({ state: 'failed', error: 'stalled', url: null }),
};

it.each<[string, (key: MediaGrant) => Promise<unknown>]>([
  ['a restore paused', () => pauseGrants(owner)],
  ['was revoked', ({ id }) => endGrant(id, 'revoked_at')],
  ['has expired', ({ id }) => endGrant(id, 'expires_at')],
  ['belongs to a closed workspace', () => closeWorkspace(true)],
])('RES-01 fetches nothing for a key that %s', async (_, happens) => {
  const key = await newKey();
  expect(await importAfter(key.auth, () => happens(key))).toEqual(STALLED);
});

it.each([
  ['may only read now', setRole],
  ['was removed', remove],
])('fetches nothing for a key whose sponsor %s', async (_, happens) => {
  const sponsor = await newMember();
  const key = await newKey(sponsor.id);
  expect(await importAfter(key.auth, () => happens(sponsor.id))).toEqual(STALLED);
});

it.each<[string, (userId: string) => Promise<unknown>]>([
  ['may only read now', setRole],
  ['was removed', remove],
  ['belongs to a closed workspace', () => closeWorkspace(true)],
])('fetches nothing for a member who %s', async (_, happens) => {
  const member = await newMember();
  expect(await importAfter(member.auth, () => happens(member.id))).toEqual(STALLED);
});

it('fetches for a key and a member who may still add media', async () => {
  const [key, member] = [await newKey(), await newMember()];
  for (const { auth } of [key, member]) {
    const { urls, row } = await importAfter(auth, async () => undefined);
    expect(urls).toEqual([LINK]);
    expect(row).toMatchObject({ state: 'failed', error: 'fetch_failed' });
  }
});

function mp4(): Uint8Array {
  const bytes = new Uint8Array(1_000).fill(7);
  bytes.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70]);
  return bytes;
}

function whileFetching(body: Uint8Array, happens: () => Promise<unknown>): ScriptedHttp {
  const http = scriptedHttp({ chunks: [body] });
  return {
    ...http,
    async request(url, init) {
      const response = await http.request(url, init);
      await happens();
      return response;
    },
  };
}

const assets = () =>
  fx.db.withTenant(fx.a.workspaceId, { kind: 'system' }, (trx) =>
    trx.selectFrom('media_assets').select('id').execute(),
  );

const BODIES = {
  'an image': () => pngFixture({ width: 31, height: 37 }),
  'a video': async () => mp4(),
};

const ENDS: Record<string, () => Promise<{ auth: Auth; happens: () => Promise<unknown> }>> = {
  'the key was revoked': async () => {
    const { id, auth } = await newKey();
    return { auth, happens: () => endGrant(id, 'revoked_at') };
  },
  'the member may only read now': async () => {
    const { id, auth } = await newMember();
    return { auth, happens: () => setRole(id) };
  },
  'the member was removed': async () => {
    const { id, auth } = await newMember();
    return { auth, happens: () => remove(id) };
  },
  'the workspace was closed': async () => {
    const { auth } = await newMember();
    return { auth, happens: () => closeWorkspace(true) };
  },
};

const DURING = Object.entries(BODIES).flatMap(([what, body]) =>
  Object.entries(ENDS).map(([why, requester]) => ({ what, why, body, requester })),
);

it.each(DURING)('saves nothing of $what when $why during the download', async (given) => {
  const { auth, happens } = await given.requester();
  const started = await startImport(fx, fx.a, { auth });
  const before = await assets();
  const http = whileFetching(await given.body(), happens);
  expect(await run(http, started)).toBe('failed');
  expect(http.urls).toEqual([LINK]);
  expect(await importRow(fx.db, started.job)).toMatchObject({
    state: 'failed',
    error: 'stalled',
    media_id: null,
  });
  expect(await assets()).toEqual(before);
});
