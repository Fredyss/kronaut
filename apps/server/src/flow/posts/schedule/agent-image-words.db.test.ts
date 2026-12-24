import { randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import type { Actor } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { internalBrand, newBrand } from '../../../steps/brands/testing.ts';
import {
  accountA,
  call,
  create,
  db,
  doc,
  errorOf,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  readyMedia,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;
let grantId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none' });
  const grant = await owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('access_grants').select('id').limit(1).executeTakeFirstOrThrow(),
  );
  grantId = grant.id;
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function brandImageBy(actor: Actor, bySeveral = false): Promise<void> {
  const brand = await newBrand(`Words ${randomUUID()}`);
  await owner.withActor(SYSTEM, (trx) => trx.deleteFrom('brand_images').execute());
  await db.withTenant(workspaceId, actor, (trx) =>
    trx
      .insertInto('brand_images')
      .values({
        workspace_id: workspaceId,
        media_asset_id: decodePublicId('media', readyMedia) ?? '',
        brand_id: internalBrand(brand),
        style_version: 1,
        layout: 'headline',
        layout_version: 1,
        format: 'square',
        background: 'main',
        texts: JSON.stringify({ headline: 'Words' }),
        agent_words: bySeveral,
      })
      .execute(),
  );
}

function withImage() {
  return {
    items: [{ doc: doc('Ahoj'), media: [{ mediaId: readyMedia }] }],
    destinations: [{ accountId: accountA, publishType: 'post' }],
  };
}

async function newKey() {
  const auth = await insertGrant({ scopes: ['posts:read', 'posts:draft', 'media:read'] });
  const { id } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('access_grants')
      .select('id')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(1)
      .executeTakeFirstOrThrow(),
  );
  return { auth, id };
}

async function otherKeyWrote(postId: string): Promise<boolean> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select('other_key_edited')
      .where('id', '=', internal(postId))
      .executeTakeFirstOrThrow(),
  );
  return row.other_key_edited;
}

async function dirty(postId: string): Promise<boolean> {
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('posts')
      .select('agent_dirty')
      .where('id', '=', internal(postId))
      .executeTakeFirstOrThrow(),
  );
  return row.agent_dirty;
}

describe('a post with a brand image', () => {
  it("needs an approval under policy none when a key wrote the image's words", async () => {
    await brandImageBy({ kind: 'grant', id: grantId });
    const post = await create(ownerAuth, withImage());
    expect(await dirty(post.id)).toBe(true);
    const response = await scheduleCall(post, { mode: 'asap' });
    expect((await errorOf(response)).code).toBe('approval_required');
  });

  it('is marked too when the image comes in with an edit', async () => {
    await brandImageBy({ kind: 'grant', id: grantId });
    const post = await create(ownerAuth, { ...withImage(), items: [{ doc: doc('Ahoj') }] });
    expect(await dirty(post.id)).toBe(false);
    const change = { expectedVersion: post.version, items: withImage().items };
    expect((await call('PATCH', `posts/${post.id}`, ownerAuth, change)).status).toBe(200);
    expect(await dirty(post.id)).toBe(true);
  });

  it('is marked too when only the version for one channel has the image', async () => {
    await brandImageBy({ kind: 'grant', id: grantId });
    const post = await create(ownerAuth, {
      items: [{ doc: doc('Ahoj') }],
      variants: [{ items: withImage().items }],
      destinations: [{ accountId: accountA, publishType: 'post', variant: 0 }],
    });
    expect(await dirty(post.id)).toBe(true);
  });

  it('is marked too when the image is written straight to a destination', async () => {
    await brandImageBy({ kind: 'grant', id: grantId });
    const post = await create(ownerAuth, { ...withImage(), items: [{ doc: doc('Ahoj') }] });
    await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
      const destination = await trx
        .selectFrom('post_destinations')
        .select('id')
        .where('post_id', '=', internal(post.id))
        .executeTakeFirstOrThrow();
      await trx
        .insertInto('destination_media')
        .values({
          workspace_id: workspaceId,
          destination_id: destination.id,
          media_asset_id: decodePublicId('media', readyMedia) ?? '',
        })
        .execute();
    });
    expect(await dirty(post.id)).toBe(true);
  });

  it("stays a person's post when a person wrote the image's words", async () => {
    await brandImageBy({ kind: 'user', id: ownerId });
    const post = await create(ownerAuth, withImage());
    expect(await dirty(post.id)).toBe(false);
  });

  it("counts another key's words as that key's edit, and its own words as its own", async () => {
    const [writer, other] = [await newKey(), await newKey()];
    await brandImageBy({ kind: 'grant', id: writer.id });
    expect(await otherKeyWrote((await create(writer.auth, withImage())).id)).toBe(false);
    expect(await otherKeyWrote((await create(other.auth, withImage())).id)).toBe(true);
  });

  it('counts the words of several keys as an edit by another key for each of them', async () => {
    const writer = await newKey();
    await brandImageBy({ kind: 'grant', id: writer.id }, true);
    expect(await otherKeyWrote((await create(writer.auth, withImage())).id)).toBe(true);
  });

  it("counts another key's words too when a person adds the image", async () => {
    const [writer, other] = [await newKey(), await newKey()];
    await brandImageBy({ kind: 'grant', id: writer.id });
    for (const [key, wrote] of [
      [writer, false],
      [other, true],
    ] as const) {
      const post = await create(key.auth, { ...withImage(), items: [{ doc: doc('Ahoj') }] });
      const change = { expectedVersion: post.version, items: withImage().items };
      expect((await call('PATCH', `posts/${post.id}`, ownerAuth, change)).status).toBe(200);
      expect(await otherKeyWrote(post.id)).toBe(wrote);
    }
  });
});
