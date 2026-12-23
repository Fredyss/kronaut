import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Auth } from '../../base/http/testing.ts';
import { type MediaDb, mediaTrail, startMediaDb, type Tenant, uuidOf } from './testing/db.ts';
import { pngFixture } from './testing.ts';

let test: TestDatabase;
let fx: MediaDb;
let a: Tenant;
let editor: Auth;
let editorId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'media-audit');
  ({ a } = fx);
  editor = await fx.member(a, 'media-audit-editor', 'editor');
  const row = await fx.db.withTenant(a.workspaceId, { kind: 'user', id: a.userId }, (trx) =>
    trx
      .selectFrom('memberships')
      .select('user_id')
      .where('workspace_id', '=', a.workspaceId)
      .where('role', '=', 'editor')
      .executeTakeFirstOrThrow(),
  );
  editorId = row.user_id;
});

afterAll(async () => {
  await fx?.stop();
  await test?.stop();
});

async function uploadAs(auth: Auth, image: Uint8Array, aiGenerated = false) {
  const body = { dataBase64: Buffer.from(image).toString('base64'), aiGenerated };
  const response = await fx.call(a, 'POST', 'media', { body, auth });
  expect(response.status).toBe(201);
  return (await response.json()) as { id: string };
}

async function remove(asset: { id: string }) {
  expect((await fx.call(a, 'DELETE', `media/${asset.id}`)).status).toBe(204);
}

function trail(asset: { id: string }) {
  return mediaTrail(fx.db, a, uuidOf(asset));
}

describe('the audit log of an image upload', () => {
  it('names the member who brings back an image that someone else uploaded and deleted', async () => {
    const image = pngFixture({ width: 3, height: 3 });
    const original = await uploadAs(fx.auth(a), image);
    await remove(original);
    expect((await uploadAs(editor, image)).id).toBe(original.id);
    const person = { actor_kind: 'user', sponsor_user_id: null, surface: 'ui', has_request: true };
    expect(await trail(original)).toEqual([
      { ...person, action: 'media.deleted', actor_id: a.userId },
      { ...person, action: 'media.restored', actor_id: editorId },
    ]);
  });

  it('records nothing when the image is there and no mark changes', async () => {
    const image = pngFixture({ width: 3, height: 4 });
    const original = await uploadAs(fx.auth(a), image);
    await uploadAs(editor, image);
    expect(await trail(original)).toEqual([]);
  });

  it('records an AI mark once per change: by a member, then by the key that locks it', async () => {
    const image = pngFixture({ width: 4, height: 3 });
    const key = await fx.grant(a, ['media:write', 'media:read']);
    const original = await uploadAs(fx.auth(a), image);
    await uploadAs(editor, image, true);
    await uploadAs(editor, image, true);
    await uploadAs(key.auth, image, true);
    await uploadAs(key.auth, image, true);
    expect(await trail(original)).toEqual([
      {
        action: 'media.ai_marked',
        actor_kind: 'user',
        actor_id: editorId,
        sponsor_user_id: null,
        surface: 'ui',
        has_request: true,
      },
      {
        action: 'media.ai_marked',
        actor_kind: 'grant',
        actor_id: key.id,
        sponsor_user_id: a.userId,
        surface: 'api',
        has_request: true,
      },
    ]);
  });

  it('records the AI mark of a new image that a member uploads', async () => {
    const asset = await uploadAs(editor, pngFixture({ width: 5, height: 3 }), true);
    expect(await trail(asset)).toMatchObject([{ action: 'media.ai_marked', actor_id: editorId }]);
  });

  it('keeps the trail inside the workspace', async () => {
    const asset = await uploadAs(editor, pngFixture({ width: 6, height: 3 }), true);
    expect(await mediaTrail(fx.db, fx.b, uuidOf(asset))).toEqual([]);
  });
});
