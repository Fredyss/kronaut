import { randomUUID } from 'node:crypto';
import { buffer } from 'node:stream/consumers';
import { decodePublicId } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { stopWrites } from '../../../base/http/caller/write-lock.ts';
import type { Auth } from '../../../base/http/testing.ts';
import { picture, styleBody } from '../../../steps/brands/style/testing.ts';
import { whileHeld } from '../../../testing/lock-wait.ts';
import type { MediaAssetDto } from '../dto.ts';
import { sniffImage } from '../sniff/sniff.ts';
import { type MediaDb, startMediaDb, uuidOf } from '../testing/db.ts';

const HEADLINE = { layout: 'headline', format: 'square', texts: { headline: 'Snow before surf' } };

let database: TestDatabase;
let owner: Database;
let media: MediaDb;
let brandId: string;
let logoId: string;

async function send(method: 'POST' | 'PUT' | 'PATCH', path: string, body: unknown, auth?: Auth) {
  const as = auth === undefined ? {} : { auth };
  return await media.call(media.a, method, path, { body, key: randomUUID(), ...as });
}

async function sent<T>(
  method: 'POST' | 'PUT' | 'PATCH',
  path: string,
  body: unknown,
  auth?: Auth,
): Promise<T> {
  const response = await send(method, path, body, auth);
  expect([200, 201]).toContain(response.status);
  return (await response.json()) as T;
}

beforeAll(async () => {
  database = await startTestDatabase();
  owner = createDatabase({ connectionString: database.ownerUrl });
  media = await startMediaDb(database, 'brand-image');
  brandId = (await sent<{ id: string }>('POST', 'brands', { name: 'Saltline' })).id;
  const dataBase64 = Buffer.from(picture('#ff0000')).toString('base64');
  logoId = (await sent<{ id: string }>('POST', `brands/${brandId}/logos`, { dataBase64 })).id;
  await sent('PUT', `brands/${brandId}/style`, styleBody(logoId));
});

afterAll(async () => {
  await media?.stop();
  await owner?.destroy();
  await database?.stop();
});

function make(change: object = {}, auth?: Auth) {
  return sent<MediaAssetDto>('POST', 'brand-images', { brandId, ...HEADLINE, ...change }, auth);
}

async function refused(change: object, auth?: Auth) {
  const response = await send('POST', 'brand-images', { brandId, ...HEADLINE, ...change }, auth);
  const { error } = (await response.json()) as { error: { code: string; details?: object[] } };
  return { status: response.status, code: error.code, detail: error.details?.[0] };
}

async function note(asset: MediaAssetDto) {
  const response = await media.call(media.a, 'GET', `brand-images/${asset.id}`);
  expect(response.status).toBe(200);
  return (await response.json()) as { agentWords: boolean; photoId: string | null };
}

let shade = 0;
async function photo(aiGenerated = false): Promise<MediaAssetDto> {
  shade += 1;
  return await media.ingest(
    media.a,
    picture(`#00${(0x40 + shade).toString(16)}60`, 400, 500),
    'photo.png',
    aiGenerated,
  );
}

function asset(id: string) {
  return owner.withActor({ kind: 'cli' }, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['ai_generated', 'ai_locked', 'storage_key', 'original_name'])
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
}

describe('making a brand image', () => {
  it('adds a normal image with its note, alt text and audit entry', async () => {
    const texts = { headline: '  Snow \n before surf ', text: 'Zimná kolekcia' };
    const image = await make({ texts, background: 'dark' });
    const styles = await media.call(media.a, 'GET', 'brand-styles');
    const { items } = (await styles.json()) as { items: { brandId: string; version: number }[] };
    expect(image).toMatchObject({
      kind: 'image',
      mime: 'image/jpeg',
      width: 1080,
      height: 1080,
      state: 'ready',
      aiGenerated: false,
      altText: 'Snow before surf. Zimná kolekcia.',
    });
    expect(await note(image)).toEqual({
      mediaId: image.id,
      brandId,
      styleVersion: items.find((style) => style.brandId === brandId)?.version,
      layout: 'headline',
      layoutVersion: 1,
      format: 'square',
      background: 'dark',
      texts: { headline: 'Snow before surf', text: 'Zimná kolekcia' },
      photoId: null,
      agentWords: false,
    });
    expect((await asset(uuidOf(image))).original_name).toBe('saltline-headline-square.jpg');
    const audit = await owner.withActor({ kind: 'cli' }, (trx) =>
      trx
        .selectFrom('audit_events')
        .select(['action', 'actor_id'])
        .where('resource_id', '=', uuidOf(image))
        .execute(),
    );
    expect(audit).toEqual([{ action: 'media.brand_image_made', actor_id: media.a.userId }]);
  });

  it('gives the same image for the same request, and leaves old ones when the style changes', async () => {
    const texts = { headline: 'Made once' };
    const first = await make({ texts });
    expect((await make({ texts })).id).toBe(first.id);
    const colours = { main: '#ff4b1f', accent: '#ffd60a', light: '#ffffff', dark: '#0a0f24' };
    await sent(
      'PUT',
      `brands/${brandId}/style`,
      styleBody(logoId, { expectedVersion: 1, colours }),
    );
    const second = await make({ texts });
    expect(second.id).not.toBe(first.id);
    const old = await media.call(media.a, 'GET', `media/${first.id}`);
    expect(((await old.json()) as MediaAssetDto).sha256).toBe(first.sha256);
  });

  it('refuses what it cannot draw, and says why', async () => {
    const long = 'Neskutočne dlhý nadpis '.repeat(5).trim();
    expect(await refused({ texts: { headline: `${long} ${long}` } })).toEqual({
      status: 422,
      code: 'unprocessable',
      detail: { path: 'body.texts.headline', code: 'text_too_long', limit: 120 },
    });
    const cases: [object, object][] = [
      [{ texts: {} }, { path: 'body.texts.headline', code: 'text_missing' }],
      [
        { texts: { headline: 'Hi', colour: 'red' } },
        { path: 'body.texts.colour', code: 'text_unknown' },
      ],
      [
        { texts: { headline: 'Go 🎉' } },
        { path: 'body.texts.headline', code: 'character_missing', character: '🎉' },
      ],
      [{ layout: 'photo' }, { path: 'body.photoId', code: 'photo_required' }],
      [{ layout: 'quote' }, { path: 'body.layout', code: 'layout_not_used' }],
      [{ photoId: 'media_nope' }, { path: 'body.photoId', code: 'photo_unknown' }],
      [{ basedOn: (await photo()).id }, { path: 'body.basedOn', code: 'image_unknown' }],
    ];
    for (const [change, detail] of cases) {
      expect((await refused(change)).detail).toEqual(detail);
    }
  });

  it('refuses a brand without a style and an archived one', async () => {
    const { id } = await sent<{ id: string }>('POST', 'brands', { name: 'No style' });
    expect((await refused({ brandId: id })).detail).toMatchObject({ code: 'style_missing' });
    await sent('PATCH', `brands/${id}`, { archived: true });
    expect((await refused({ brandId: id })).code).toBe('brand_archived');
  });

  it('refuses a photo of another workspace', async () => {
    const foreign = await media.ingest(media.b, picture('#123456'));
    const change = { layout: 'photo', photoId: foreign.id };
    expect((await refused(change)).detail).toMatchObject({ code: 'photo_unknown' });
  });
});

describe('who may make one', () => {
  it('refuses a restricted key, a restricted member and a viewer', async () => {
    const restricted = await media.grant(media.a, ['media:write', 'media:read'], true);
    const viewer = await media.member(media.a, 'image-viewer', 'viewer');
    const editor = await media.member(media.a, 'image-restricted', 'editor', true);
    for (const auth of [restricted.auth, viewer, editor]) {
      expect((await refused({}, auth)).status).toBe(403);
    }
    const image = await make();
    const read = await media.call(media.a, 'GET', `brand-images/${image.id}`, {
      auth: restricted.auth,
    });
    expect(read.status).toBe(403);
  });
});

describe('many images at once', () => {
  it('are refused past the limit and leave the database free for others', async () => {
    const asked = Array.from({ length: 12 }, () =>
      send('POST', 'brand-images', { brandId, ...HEADLINE }),
    );
    const read = await media.call(media.a, 'GET', 'brand-styles');
    expect(read.status).toBe(200);
    const statuses = (await Promise.all(asked)).map((response) => response.status);
    expect(new Set(statuses)).toEqual(new Set([201, 503]));
    expect(statuses.filter((status) => status === 503).length).toBeGreaterThanOrEqual(6);
    await make();
  });

  it('hold up no sign-out while they are drawn', async () => {
    let gathered: unknown;
    const response = await whileHeld(
      owner,
      async (trx) => {
        await stopWrites(trx, media.a.userId);
      },
      () => send('POST', 'brand-images', { brandId, ...HEADLINE }),
      async () => {
        const { rows } = await owner.withActor({ kind: 'cli' }, (trx) =>
          sql`select 1 from pg_locks w join pg_locks r on r.pid = w.pid
               where not w.granted and w.locktype = 'advisory' and r.relation = 'brand_styles'::regclass`.execute(
            trx,
          ),
        );
        gathered = rows.length;
      },
    );
    expect(response.status).toBe(201);
    expect(gathered).toBeGreaterThan(0);
  });
});

describe('who wrote the words', () => {
  it('counts for the same image too when it is made again by a key', async () => {
    const key = await media.grant(media.a, ['media:write']);
    const texts = { headline: 'Two hands, one sentence' };
    const first = await make({ texts });
    expect((await note(first)).agentWords).toBe(false);
    const again = await make({ texts }, key.auth);
    expect(again.id).toBe(first.id);
    expect((await note(first)).agentWords).toBe(true);
    await make({ texts });
    expect((await note(first)).agentWords).toBe(true);
    await expect(
      media.db.withTenant(media.a.workspaceId, { kind: 'user', id: media.a.userId }, (trx) =>
        trx
          .updateTable('brand_images')
          .set({ agent_words: false })
          .where('media_asset_id', '=', uuidOf(first))
          .execute(),
      ),
    ).rejects.toMatchObject({ code: 'KR005' });
  });

  it("marks a key's image, and an image a person makes from it with other words", async () => {
    const key = await media.grant(media.a, ['media:write']);
    const texts = { headline: 'Written by an agent' };
    const image = await make({ texts }, key.auth);
    expect((await note(image)).agentWords).toBe(true);
    const edited = await make({ texts: { headline: 'Edited by hand' }, basedOn: image.id });
    expect((await note(edited)).agentWords).toBe(true);
    const again = await make({ texts });
    expect((await note(again)).agentWords).toBe(true);
  });

  it('marks an image whose photo is an image with the words of a key', async () => {
    const key = await media.grant(media.a, ['media:write']);
    const inner = await make({ texts: { headline: 'Inner words' } }, key.auth);
    const outer = await make({ texts: { headline: 'Outer' }, photoId: inner.id });
    expect((await note(outer)).agentWords).toBe(true);
  });
});

describe('which agent wrote the words', () => {
  async function writer(image: MediaAssetDto) {
    const row = await owner.withActor({ kind: 'cli' }, (trx) =>
      trx
        .selectFrom('brand_images')
        .select(['agent_words', 'words_grant_id', 'created_by_grant_id'])
        .where('media_asset_id', '=', uuidOf(image))
        .executeTakeFirstOrThrow(),
    );
    return row;
  }

  it('is kept when a person changes them, and is nobody in particular once two agents wrote', async () => {
    const first = await media.grant(media.a, ['media:write']);
    const second = await media.grant(media.a, ['media:write']);
    const own = await make({ texts: { headline: 'First agent' } }, first.auth);
    const { created_by_grant_id: firstId } = await writer(own);
    expect(await writer(own)).toMatchObject({ agent_words: true, words_grant_id: firstId });
    const edited = await make({ texts: { headline: 'A person after it' }, basedOn: own.id });
    expect(await writer(edited)).toMatchObject({ words_grant_id: firstId });
    const mixed = await make(
      { texts: { headline: 'Second agent' }, basedOn: edited.id },
      second.auth,
    );
    expect(await writer(mixed)).toMatchObject({ agent_words: true, words_grant_id: null });
    const after = await make({ texts: { headline: 'A person again' }, basedOn: mixed.id });
    expect(await writer(after)).toMatchObject({ agent_words: true, words_grant_id: null });
    const over = await make({ texts: { headline: 'On its photo' }, photoId: own.id }, second.auth);
    expect(await writer(over)).toMatchObject({ agent_words: true, words_grant_id: null });
  });

  it('stays the first agent when another one makes the same image', async () => {
    const first = await media.grant(media.a, ['media:write']);
    const second = await media.grant(media.a, ['media:write']);
    const texts = { headline: 'Same words twice' };
    const image = await make({ texts }, first.auth);
    const before = await writer(image);
    expect((await make({ texts }, second.auth)).id).toBe(image.id);
    expect(await writer(image)).toEqual(before);
    await expect(
      media.db.withTenant(media.a.workspaceId, { kind: 'user', id: media.a.userId }, (trx) =>
        trx
          .updateTable('brand_images')
          .set({ words_grant_id: null })
          .where('media_asset_id', '=', uuidOf(image))
          .execute(),
      ),
    ).rejects.toMatchObject({ code: 'KR005' });
  });
});

describe('the AI label', () => {
  it('comes from the photo, and stays locked when it is locked there', async () => {
    const labelled = await photo(true);
    const image = await make({ layout: 'photo', photoId: labelled.id });
    expect(await asset(uuidOf(image))).toMatchObject({ ai_generated: true, ai_locked: false });

    const plain = await photo();
    const key = await media.grant(media.a, ['media:write']);
    await media.call(media.a, 'POST', `media/${plain.id}/ai-generated`, { auth: key.auth });
    const locked = await make({ layout: 'photo', photoId: plain.id });
    expect(await asset(uuidOf(locked))).toMatchObject({ ai_generated: true, ai_locked: true });
  });

  it('reaches images made from the photo, and from those, when it is set later', async () => {
    const source = await photo();
    const first = await make({ layout: 'photo', photoId: source.id });
    const second = await make({ layout: 'photo', photoId: first.id });
    const key = await media.grant(media.a, ['media:write']);
    await media.call(media.a, 'POST', `media/${source.id}/ai-generated`, { auth: key.auth });
    for (const image of [first, second]) {
      expect(await asset(uuidOf(image))).toMatchObject({ ai_generated: true, ai_locked: true });
    }
  });
});

describe('the media library', () => {
  it('says which images were made from a layout', async () => {
    const [plain, made] = [await photo(), await make({ texts: { headline: 'Told apart' } })];
    const listed = await media.call(media.a, 'GET', 'media', {});
    const { items } = (await listed.json()) as { items: { id: string; brandImage: boolean }[] };
    const flags = new Map(items.map((item) => [item.id, item.brandImage]));
    expect([flags.get(plain.id), flags.get(made.id)]).toEqual([false, true]);
  });
});

type Damage = (file: Buffer) => Buffer | null;

describe('a damaged file', () => {
  type Table = 'media_assets' | 'brand_logos';
  const rowOf = (table: Table, id: string) =>
    owner.withActor({ kind: 'cli' }, async (trx) => {
      const { rows } = await sql<{ storage_key: string; damaged_at: Date | null }>`
        select storage_key, damaged_at from ${sql.table(table)} where id = ${id}`.execute(trx);
      return rows[0];
    });
  const keyOf = async (table: Table, id: string) => (await rowOf(table, id))?.storage_key ?? '';

  async function whileDamaged<T>(key: string, damage: Damage, ask: () => Promise<T>) {
    const opened = await media.store.open(key);
    if (opened === null) throw new Error('no file');
    const file = await buffer(opened.stream);
    await media.store.delete(key);
    const bytes = damage(file);
    if (bytes !== null) await putBytes(media.store, key, bytes);
    try {
      return await ask();
    } finally {
      await media.store.delete(key);
      await putBytes(media.store, key, file);
    }
  }

  const DAMAGES: readonly (readonly [string, Damage])[] = [
    ['one byte is another', (file) => Buffer.concat([file.subarray(0, -1), Buffer.from([1])])],
    ['the file is missing', () => null],
  ];

  it.each(DAMAGES)(
    'is marked while it can’t be used, and never gets into an image as its photo when %s',
    async (_, damage) => {
      const { id } = await photo();
      const key = await keyOf('media_assets', uuidOf({ id }));
      const texts = { headline: 'Snow' };
      const answer = await whileDamaged(key, damage, () =>
        refused({ layout: 'photo', photoId: id, texts }),
      );
      expect(answer).toMatchObject({
        status: 422,
        detail: { path: 'body.photoId', code: 'photo_damaged' },
      });
      expect((await rowOf('media_assets', uuidOf({ id })))?.damaged_at).toBeInstanceOf(Date);
      await make({ layout: 'photo', photoId: id, texts });
      expect((await rowOf('media_assets', uuidOf({ id })))?.damaged_at).toBeNull();
    },
  );

  it.each(DAMAGES)(
    'is marked while it can’t be used, and never gets in as the logo when %s',
    async (_, damage) => {
      const logo = decodePublicId('brandLogo', logoId) ?? '';
      const key = await keyOf('brand_logos', logo);
      const { colours, headingFont, textFont, logos } = styleBody(logoId);
      const look = { colours, headingFont, textFont, logos };
      const details = await whileDamaged(key, damage, async () => {
        const preview = await send('POST', 'brand-images/preview', { brandId, ...HEADLINE, look });
        const { error } = (await preview.json()) as { error: { details: object[] } };
        return [(await refused({})).detail, ...error.details];
      });
      expect(details).toEqual([
        { path: 'body.brandId', code: 'logo_damaged' },
        { path: 'body.look.logos', code: 'logo_damaged' },
      ]);
      expect((await rowOf('brand_logos', logo))?.damaged_at).toBeInstanceOf(Date);
      await make({});
      expect((await rowOf('brand_logos', logo))?.damaged_at).toBeNull();
    },
  );
});

describe('the preview', () => {
  it('draws an unsaved look with a placeholder photo and stores nothing', async () => {
    const library = async () => {
      const listed = await media.call(media.a, 'GET', 'media', {});
      return ((await listed.json()) as { items: unknown[] }).items.length;
    };
    const before = await library();
    const { colours, headingFont, textFont, logos } = styleBody(logoId);
    const drawn = await sent<{ dataBase64: string; width: number }>(
      'POST',
      'brand-images/preview',
      {
        ...{ brandId, layout: 'product', format: 'portrait', texts: { name: 'Hoodie' } },
        look: { colours, headingFont, textFont, logos },
      },
    );
    const sniffed = sniffImage(Buffer.from(drawn.dataBase64, 'base64'));
    expect(sniffed).toMatchObject({
      ok: true,
      image: { format: 'jpeg', width: 1080, height: 1350 },
    });
    expect(await library()).toBe(before);
    const kept = await owner.withActor({ kind: 'cli' }, (trx) =>
      sql`select key from idempotency_keys where response_body ? 'dataBase64'`.execute(trx),
    );
    expect(kept.rows).toEqual([]);
  });

  it('is closed to keys', async () => {
    const key = await media.grant(media.a, ['media:write']);
    const response = await send('POST', 'brand-images/preview', { brandId, ...HEADLINE }, key.auth);
    expect(response.status).toBe(401);
  });
});
