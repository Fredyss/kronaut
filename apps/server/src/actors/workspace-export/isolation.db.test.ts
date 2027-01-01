import { randomBytes } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runExport } from './run.ts';
import type { ExportRef } from './store.ts';
import { EXPORTED_TABLES } from './tables.ts';
import { TABLES_LEFT_OUT } from './tables-left-out.ts';
import { type Filled, fillTenantTables } from './testing/fill.ts';
import {
  addMediaFile,
  type ExportsDb,
  putFile,
  sha256,
  startExports,
  type Tenant,
} from './testing/setup.ts';
import { readZip, type ZipContent } from './testing/zip.ts';

interface Side {
  readonly tenant: Tenant;
  readonly rows: Filled;
  readonly file: Buffer;
  readonly mediaId: string;
  readonly logo: Buffer;
}

const LEFT_OUT = new Set(Object.values(TABLES_LEFT_OUT).flat());
const MARK = /(?:alpha|bravo):\w+\.\w+/;
const ID = /^[0-9a-f-]{36}$/;

let test: TestDatabase;
let exports: ExportsDb;
let a: Side;
let b: Side;

async function side(label: string): Promise<Side> {
  const tenant = await exports.tenant(label);
  const logo = Buffer.from(`${label} logo ${randomBytes(48).toString('hex')}`);
  const rows = await fillTenantTables(exports.owner, {
    label,
    workspaceId: tenant.workspaceId,
    given: { brand_logos: { sha256: sha256(logo) } },
  });
  const file = Buffer.from(`${label} file ${randomBytes(48).toString('hex')}`);
  const mediaId = await addMediaFile(exports, tenant.workspaceId, file);
  await putFile(exports, String(rows.get('brand_logos')?.storage_key), logo);
  return { tenant, rows, file, mediaId, logo };
}

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
  a = await side('alpha');
  b = await side('bravo');
  await exports.query(sql`
    insert into provider_apps (provider, client_id) values ('mastodon', 'the-server-app')`);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
});

function marks(value: unknown): string[] {
  if (Buffer.isBuffer(value)) return [value.toString('hex')];
  if (Array.isArray(value)) return value.flatMap(marks);
  if (typeof value !== 'string') return [];
  return ID.test(value) ? [value] : [...(MARK.exec(value) ?? [])];
}

function idsAndTexts(rows: Filled, wanted: (table: string, column: string) => boolean): string[] {
  return [...rows].flatMap(([table, row]) =>
    Object.entries(row).flatMap(([column, value]) =>
      column !== 'workspace_id' && wanted(table, column) ? marks(value) : [],
    ),
  );
}

function leaks(zip: ZipContent, words: readonly string[]): string[] {
  return words.filter((word) => zip.all.includes(word));
}

function ownWords({ tenant, rows, mediaId }: Side): string[] {
  const { label, userId, workspaceId } = tenant;
  return [...idsAndTexts(rows, () => true), userId, workspaceId, `${label}@example.test`, mediaId];
}

async function exportOf(tenant: Tenant): Promise<{ ref: ExportRef; zip: ZipContent }> {
  const ref = await exports.request(tenant);
  expect(await runExport(exports.deps, ref, { final: false })).toBe('ready');
  return { ref, zip: await readZip(exports.files, ref.id) };
}

describe('TEN-03: worker_export_isolation', () => {
  it('puts nothing of another workspace and no server app into an export (TEN-03)', async () => {
    const { zip } = await exportOf(a.tenant);
    expect(leaks(zip, ownWords(b))).toEqual([]);
    expect(zip.all.includes(b.file)).toBe(false);
    expect(zip.all.includes(b.logo)).toBe(false);
    expect(zip.all.includes('the-server-app')).toBe(false);
    expect(zip.rows('provider_apps')).toHaveLength(1);
    expect(zip.bytes(`media/${a.mediaId}.png`)).toEqual(a.file);
    expect(zip.bytes(`logos/${a.rows.get('brand_logos')?.id}.png`)).toEqual(a.logo);
  });

  it('keeps two exports apart that are made at the same time (TEN-03)', async () => {
    const [left, right] = await Promise.all([exportOf(a.tenant), exportOf(b.tenant)]);
    expect(leaks(left.zip, ownWords(b))).toEqual([]);
    expect(leaks(right.zip, ownWords(a))).toEqual([]);
    expect(left.zip.bytes(`media/${a.mediaId}.png`)).toEqual(a.file);
    expect(right.zip.bytes(`media/${b.mediaId}.png`)).toEqual(b.file);
  });

  it('writes nothing for a job that names an export of another workspace (TEN-03)', async () => {
    const ref = await exports.request(b.tenant);
    const before = { row: await exports.row(ref), files: await exports.listed() };
    const crossed = { workspaceId: a.tenant.workspaceId, id: ref.id };
    expect(await runExport(exports.deps, crossed, { final: false })).toBe('skipped');
    expect({ row: await exports.row(ref), files: await exports.listed() }).toEqual(before);
    await runExport(exports.deps, ref, { final: false });
  });

  it('refuses the owner of another workspace and an admin (TEN-03)', async () => {
    const { ref } = await exportOf(a.tenant);
    const admin = await exports.member(a.tenant, 'alpha-admin', 'admin');
    const file = `${exports.pathOf(a.tenant, ref)}/file`;
    const crossed = `${exports.pathOf(b.tenant, ref)}/file`;
    expect((await exports.call(b.tenant.auth, 'GET', file)).status).toBe(404);
    expect((await exports.call(b.tenant.auth, 'GET', crossed)).status).toBe(404);
    expect((await exports.call(admin, 'GET', file)).status).toBe(403);
    const own = await exports.call(a.tenant.auth, 'GET', file);
    expect(own.status).toBe(200);
    await own.body?.cancel();
  });
});

describe('the content of an export', () => {
  it('holds every column that is exported, and no other', async () => {
    const { zip } = await exportOf(a.tenant);
    for (const { table, file, columns } of EXPORTED_TABLES) {
      const [row] = zip.rows(file);
      const extra = table === 'memberships' ? ['display_name', 'email'] : [];
      expect(Object.keys(row ?? {}), table).toEqual([...columns, ...extra]);
    }
    const exported = (table: string, column: string) =>
      EXPORTED_TABLES.some((entry) => entry.table === table && entry.columns.includes(column));
    const words = idsAndTexts(a.rows, exported);
    expect(words.length).toBeGreaterThan(200);
    expect(words.filter((word) => !zip.all.includes(word))).toEqual([]);
  });

  it('holds no sealed token, secret, key or token hash (SEC-01)', async () => {
    const { zip } = await exportOf(a.tenant);
    const kept = (table: string, column: string) =>
      !LEFT_OUT.has(table) &&
      !EXPORTED_TABLES.some((entry) => entry.table === table && column in entry.left);
    const canaries = idsAndTexts(
      a.rows,
      (table, column) => !kept(table, column) && !/_id$|^id$/.test(column),
    );
    const sealed = [...a.rows].flatMap(([table, row]) =>
      Object.entries(row).flatMap(([column, value]) =>
        Buffer.isBuffer(value) && !kept(table, column) ? [value.toString()] : [],
      ),
    );
    expect(canaries.length).toBeGreaterThan(40);
    expect(leaks(zip, [...canaries, ...sealed])).toEqual([]);
  });

  it('lists every file with its rows, and names the members', async () => {
    const { zip } = await exportOf(a.tenant);
    const manifest = zip.manifest();
    expect(manifest).toMatchObject({
      format: 'kronaut-workspace-export',
      version: 1,
      workspaceId: a.tenant.workspaceId,
    });
    const files = EXPORTED_TABLES.map(({ file }) => `data/${file}.json`);
    expect(Object.keys(manifest.rows)).toEqual(files);
    for (const { file } of EXPORTED_TABLES) {
      expect(manifest.rows[`data/${file}.json`], file).toBe(zip.rows(file).length);
    }
    expect(zip.rows('organizations')).toEqual([{ id: expect.any(String), name: 'alpha' }]);
    expect(zip.rows('members')).toContainEqual(
      expect.objectContaining({
        user_id: a.tenant.userId,
        role: 'owner',
        display_name: 'alpha',
        email: 'alpha@example.test',
      }),
    );
  });
});
