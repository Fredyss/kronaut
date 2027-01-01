import { randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  type MediaCall,
  type MediaDb,
  startMediaDb,
  type Tenant,
} from '../../../actors/media/testing/db.ts';
import { isLockFree } from '../../../testing/lock-wait.ts';
import { COLOURS, picture, styleBody } from './testing.ts';
import { removeUnusedLogos } from './unused-logos.ts';

interface Style {
  readonly brandId: string;
  readonly version: number;
  readonly backgrounds: string[];
  readonly logos: { onLight: { url: string } | null; onDark: { url: string } | null };
}

let database: TestDatabase;
let owner: Database;
let media: MediaDb;

beforeAll(async () => {
  database = await startTestDatabase();
  owner = createDatabase({ connectionString: database.ownerUrl });
  media = await startMediaDb(database, 'brand-style');
});

afterAll(async () => {
  await media?.stop();
  await owner?.destroy();
  await database?.stop();
});

function write(
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  body: unknown,
  options: MediaCall & { readonly tenant?: Tenant } = {},
) {
  const { tenant = media.a, ...rest } = options;
  return media.call(tenant, method, path, { body, key: randomUUID(), ...rest });
}

async function newBrand(tenant: Tenant = media.a): Promise<string> {
  const made = await write('POST', 'brands', { name: `Brand ${randomUUID()}` }, { tenant });
  expect(made.status).toBe(201);
  return ((await made.json()) as { id: string }).id;
}

function upload(brandId: string, bytes: Uint8Array, options: MediaCall = {}) {
  const dataBase64 = Buffer.from(bytes).toString('base64');
  return write('POST', `brands/${brandId}/logos`, { dataBase64 }, options);
}

async function newLogo(brandId: string): Promise<string> {
  const added = await upload(brandId, picture('#ff0000'));
  expect(added.status).toBe(201);
  return ((await added.json()) as { id: string }).id;
}

function save(brandId: string, body: unknown, options: MediaCall = {}) {
  return write('PUT', `brands/${brandId}/style`, body, options);
}

async function styles(options: MediaCall = {}, tenant: Tenant = media.a): Promise<Style[]> {
  const listed = await media.call(tenant, 'GET', 'brand-styles', options);
  expect(listed.status).toBe(200);
  return ((await listed.json()) as { items: Style[] }).items;
}

async function refusal(response: Response) {
  const { error } = (await response.json()) as {
    error: { code: string; details?: { path: string; code: string }[] };
  };
  return [response.status, error.code, error.details?.[0]?.code];
}

async function audits(brandId: string): Promise<string[]> {
  const rows = await owner.withActor({ kind: 'cli' }, (trx) =>
    trx
      .selectFrom('audit_events')
      .select('action')
      .where('brand_id', '=', decodePublicId('brand', brandId))
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
  return rows.map((row) => row.action);
}

async function logoCount(brandId: string): Promise<number> {
  const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
    sql<{ n: string }>`select count(*) as n from brand_logos
      where brand_id = ${decodePublicId('brand', brandId)}`.execute(trx),
  );
  return Number(rows[0]?.n);
}

describe('saving a brand style', () => {
  it('stores it, reads it back and records both writes', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    const tone = {
      description: ' Stručne. ',
      use: ['ty', 'ty', ' '],
      avoid: [],
      samples: ['A\nB'],
    };
    const saved = await save(brandId, styleBody(logo, { tone }));
    expect(saved.status).toBe(200);
    const mine = (await styles()).find((style) => style.brandId === brandId);
    expect(mine).toMatchObject({
      version: 1,
      colours: { ...COLOURS, main: '#1743ff' },
      logos: { onLight: null, onDark: { width: 300, height: 80 } },
      tone: { description: 'Stručne.', use: ['ty'], samples: ['A\nB'] },
      backgrounds: ['main', 'accent', 'light', 'dark'],
    });
    expect(mine?.logos.onDark?.url).toMatch(/^https:\/\/media\.example\.test\//);
    expect(await audits(brandId)).toEqual([
      'brand.created',
      'brand.logo_added',
      'brand.style_updated',
    ]);
  });

  it('refuses a change made on an older version', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    expect((await save(brandId, styleBody(logo))).status).toBe(200);
    expect(await refusal(await save(brandId, styleBody(logo)))).toEqual([
      409,
      'version_conflict',
      undefined,
    ]);
    const next = await save(brandId, styleBody(logo, { expectedVersion: 1 }));
    expect(((await next.json()) as Style).version).toBe(2);
  });

  it('lets only one of two saves at once through', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    const saves = await Promise.all([1, 2].map(() => save(brandId, styleBody(logo))));
    expect(saves.map((response) => response.status).sort()).toEqual([200, 409]);
  });

  it('says which colours no text can be read on', async () => {
    const brandId = await newBrand();
    const colours = { main: '#808080', accent: '#000000', light: '#aaaaaa', dark: '#555555' };
    const saved = await save(brandId, styleBody(await newLogo(brandId), { colours }));
    expect(((await saved.json()) as Style).backgrounds).toEqual(['accent']);
  });

  it("needs a logo, and only takes the brand's own", async () => {
    const brandId = await newBrand();
    const foreign = await newLogo(await newBrand());
    expect(await refusal(await save(brandId, styleBody(null)))).toEqual([
      422,
      'unprocessable',
      'logo_missing',
    ]);
    expect(await refusal(await save(brandId, styleBody(foreign)))).toEqual([
      422,
      'unprocessable',
      'logo_unknown',
    ]);
  });

  it('refuses an archived brand', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    await write('PATCH', `brands/${brandId}`, { archived: true });
    expect((await save(brandId, styleBody(logo))).status).toBe(409);
    expect((await upload(brandId, picture('#ff0000'))).status).toBe(409);
  });

  it.each([
    ['a colour that is not a hex colour', { colours: { ...COLOURS, main: 'red"/><image' } }],
    ['a font Kronaut does not ship', { headingFont: 'comic' }],
    ['a layout Kronaut does not ship', { layouts: ['mine'] }],
    ['no layout', { layouts: [] }],
    [
      'a control character in the tone',
      { tone: { description: 'a\u0007', use: [], avoid: [], samples: [] } },
    ],
    [
      'half of an emoji in a tone text',
      { tone: { description: 'a\ud83d', use: [], avoid: [], samples: [] } },
    ],
    [
      'half of an emoji in a tone word',
      { tone: { description: '', use: ['\ude00'], avoid: [], samples: [] } },
    ],
    [
      'a tone word that is too long once its letters are normalized',
      { tone: { description: '', use: ['\u0958'.repeat(30)], avoid: [], samples: [] } },
    ],
    [
      'a tone text that is too long once its letters are normalized',
      { tone: { description: '\u0958'.repeat(600), use: [], avoid: [], samples: [] } },
    ],
  ])('refuses %s', async (_name, change) => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    expect((await save(brandId, styleBody(logo, change))).status).toBe(400);
  });
});

describe('who may use a brand style', () => {
  it('lets no editor and no key change it or add a logo', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    const editor = await media.member(media.a, 'style-editor', 'editor');
    const key = await media.grant(media.a, ['brands:read', 'media:write']);
    for (const [auth, status] of [
      [editor, 403],
      [key.auth, 401],
    ] as const) {
      expect((await save(brandId, styleBody(logo), { auth })).status).toBe(status);
      expect((await upload(brandId, picture('#ff0000'), { auth })).status).toBe(status);
    }
  });

  it('shows a restricted key and member only the brands in its scope', async () => {
    const brandId = await newBrand();
    await save(brandId, styleBody(await newLogo(brandId)));
    const whole = await media.grant(media.a, ['brands:read']);
    const restricted = await media.grant(media.a, ['brands:read'], true);
    const ids = async (auth: MediaCall['auth']) =>
      (await styles(auth === undefined ? {} : { auth })).map((style) => style.brandId);
    expect(await ids(whole.auth)).toContain(brandId);
    expect(await ids(restricted.auth)).toEqual([]);
    const member = await media.member(media.a, 'style-restricted', 'editor', true);
    expect(await ids(member)).toEqual([]);
  });

  it('keeps workspaces apart', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    await save(brandId, styleBody(logo));
    expect(await styles({}, media.b)).toEqual([]);
    const other = await newBrand(media.b);
    const stolen = await write('PUT', `brands/${other}/style`, styleBody(logo), {
      tenant: media.b,
    });
    expect(await refusal(stolen)).toEqual([422, 'unprocessable', 'logo_unknown']);
    const foreign = await write('PUT', `brands/${brandId}/style`, styleBody(logo), {
      tenant: media.b,
    });
    expect(foreign.status).toBe(404);
  });
});

describe('uploading a logo', () => {
  it.each([
    ['an SVG', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 415, 'logo_unsupported'],
    [
      'a broken PNG',
      Buffer.from('\x89PNG\r\n\x1a\n and no more', 'latin1'),
      422,
      'logo_undecodable',
    ],
  ])('refuses %s', async (_name, bytes, status, code) => {
    const refused = await refusal(await upload(await newBrand(), bytes));
    expect([refused[0], refused[2]]).toEqual([status, code]);
  });

  it('writes its file under the lock that everything else takes for a stored file', async () => {
    const { put } = media.store;
    const free: boolean[] = [];
    const spy = vi.spyOn(media.store, 'put').mockImplementation(async (key, ...given) => {
      free.push(await isLockFree(owner, `media_key:${key}`));
      return await put(key, ...given);
    });
    await newLogo(await newBrand()).finally(() => spy.mockRestore());
    expect(free).toEqual([false]);
  });

  it('keeps it out of the media library', async () => {
    await newLogo(await newBrand());
    const library = await media.call(media.a, 'GET', 'media');
    expect(((await library.json()) as { items: unknown[] }).items).toEqual([]);
  });

  it('is dropped with its file after a day without a style, never the one in use', async () => {
    const brandId = await newBrand();
    const [used, old, fresh] = [
      await newLogo(brandId),
      await newLogo(brandId),
      await newLogo(brandId),
    ];
    await save(brandId, styleBody(used));
    const aged = [used, old].map((id) => decodePublicId('brandLogo', id) ?? '');
    const deps = { db: media.db, store: media.store, logger: pino({ level: 'silent' }) };
    const rows = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql<{ storage_key: string }>`update brand_logos set created_at = now() - interval '25 hours'
        where id = any(${aged}) returning storage_key`.execute(trx),
    );
    expect(JSON.parse(await removeUnusedLogos(deps))).toMatchObject({ logos: 0 });
    await owner.withActor({ kind: 'cli' }, async (trx) => {
      await sql`alter table brand_styles disable trigger trg_set_updated_at`.execute(trx);
      await sql`update brand_styles set updated_at = now() - interval '25 hours'
        where brand_id = ${decodePublicId('brand', brandId)}`.execute(trx);
      await sql`alter table brand_styles enable trigger trg_set_updated_at`.execute(trx);
    });
    expect(JSON.parse(await removeUnusedLogos(deps))).toEqual({ logos: 1, orphaned: 0, failed: 0 });
    expect(await logoCount(brandId)).toBe(2);
    const files = rows.rows.map((row) => media.store.has(row.storage_key));
    expect((await Promise.all(files)).sort()).toEqual([false, true]);
    expect((await save(brandId, styleBody(fresh, { expectedVersion: 1 }))).status).toBe(200);
  });

  it('is refused while twenty others wait for a style', async () => {
    const brandId = await newBrand();
    for (let i = 0; i < 20; i += 1) await newLogo(brandId);
    const refused = await refusal(await upload(brandId, picture('#00ff00')));
    expect(refused).toEqual([409, 'conflict', 'too_many_logos']);
  });

  it('is kept by the database while a style uses it', async () => {
    const brandId = await newBrand();
    const logo = await newLogo(brandId);
    await save(brandId, styleBody(logo));
    const id = decodePublicId('brandLogo', logo);
    await expect(
      media.db.withTenant(media.a.workspaceId, { kind: 'user', id: media.a.userId }, (trx) =>
        trx.deleteFrom('brand_logos').where('id', '=', id).execute(),
      ),
    ).rejects.toMatchObject({ code: '23503' });
  });
});
