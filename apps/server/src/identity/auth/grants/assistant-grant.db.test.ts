import { randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  accountA,
  CLI,
  db,
  owner,
  ownerId,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await owner.withActor(CLI, (trx) =>
    trx.deleteFrom('access_grants').where('kind', '=', 'internal_ai').execute(),
  );
});

function asMember<T>(fn: (trx: TenantDb) => Promise<T>): Promise<T> {
  return db.withTenant(workspaceId, { kind: 'user', id: ownerId }, fn);
}

function grantRow(kind: string, id = randomUUID(), scopes = ['posts:draft']) {
  return {
    workspace_id: workspaceId,
    id,
    kind,
    name: 'Assistant',
    sponsor_user_id: ownerId,
    scopes,
  };
}

function insert(trx: TenantDb, kind: string, scopes: string[]) {
  return trx
    .insertInto('access_grants')
    .values(grantRow(kind, undefined, scopes))
    .returning('id')
    .executeTakeFirstOrThrow();
}

function assistantGrant(scopes = ['posts:draft']) {
  return asMember((trx) => insert(trx, 'internal_ai', scopes));
}

function tokenRow(grantId: string) {
  return {
    workspace_id: workspaceId,
    grant_id: grantId,
    kind: 'key',
    key_id: randomBytes(8).toString('hex'),
    token_hash: randomBytes(32),
    hash_key_version: 1,
  };
}

function token(trx: TenantDb, grantId: string) {
  return trx
    .insertInto('grant_tokens')
    .values(tokenRow(grantId))
    .returning('id')
    .executeTakeFirstOrThrow();
}

describe("the assistant's grant in the database (ADR-0099)", () => {
  it.each([
    [['posts:read']],
    [['posts:draft', 'posts:schedule']],
    [['posts:draft', 'posts:submit']],
    [['posts:draft', 'ai:generate']],
    [['posts:draft', 'posts:draft']],
  ])('refuses the scopes %j', async (scopes) => {
    await expect(assistantGrant(scopes)).rejects.toMatchObject({
      constraint: 'ck_access_grants_assistant_scopes',
    });
  });

  it('refuses to widen it later', async () => {
    const { id } = await assistantGrant();
    const widen = asMember((trx) =>
      trx
        .updateTable('access_grants')
        .set({ scopes: ['posts:draft', 'posts:schedule'] })
        .where('id', '=', id)
        .execute(),
    );
    await expect(widen).rejects.toMatchObject({ constraint: 'ck_access_grants_assistant_scopes' });
  });

  it('refuses it a token, also one moved from an API key', async () => {
    const { id } = await assistantGrant();
    await expect(asMember((trx) => token(trx, id))).rejects.toMatchObject({ code: 'KR006' });

    const moved = asMember(async (trx) => {
      const key = await insert(trx, 'api_key', ['posts:read']);
      const { id: tokenId } = await token(trx, key.id);
      await trx
        .updateTable('grant_tokens')
        .set({ grant_id: id })
        .where('id', '=', tokenId)
        .execute();
    });
    await expect(moved).rejects.toMatchObject({ code: 'KR006' });
  });

  it('refuses to turn a key that has a token into it', async () => {
    const turned = asMember(async (trx) => {
      const key = await insert(trx, 'api_key', ['posts:draft']);
      await token(trx, key.id);
      await trx
        .updateTable('access_grants')
        .set({ kind: 'internal_ai' })
        .where('id', '=', key.id)
        .execute();
    });
    await expect(turned).rejects.toMatchObject({ code: 'KR005' });
  });

  it('refuses a token that comes in one statement with it', async () => {
    const id = randomUUID();
    const together = asMember((trx) =>
      trx
        .with('g', (q) => q.insertInto('access_grants').values(grantRow('internal_ai', id)))
        .insertInto('grant_tokens')
        .values(tokenRow(id))
        .execute(),
    );
    await expect(together).rejects.toMatchObject({ code: 'KR006' });
  });

  it('refuses it the id of a key that has a token', async () => {
    const swapped = asMember(async (trx) => {
      const key = await insert(trx, 'api_key', ['posts:draft']);
      await token(trx, key.id);
      await trx
        .updateTable('access_grants')
        .set({ id: randomUUID() })
        .where('id', '=', key.id)
        .execute();
    });
    await expect(swapped).rejects.toMatchObject({ code: 'KR005' });
  });

  it('refuses a token while another transaction is still adding it', async () => {
    const id = randomUUID();
    await asMember(async (trx) => {
      await trx.insertInto('access_grants').values(grantRow('internal_ai', id)).execute();
      await expect(asMember((other) => token(other, id))).rejects.toMatchObject({ code: 'KR006' });
    });
  });

  it('refuses it a standing approval', async () => {
    const { id } = await assistantGrant();
    const standing = asMember((trx) =>
      trx
        .insertInto('standing_approvals')
        .values({
          workspace_id: workspaceId,
          grant_id: id,
          social_account_id: decodePublicId('socialAccount', accountA) ?? '',
          granted_by_user_id: ownerId,
          window_start: new Date(Date.now() + 60_000),
          window_end: new Date(Date.now() + 3_600_000),
          daily_cap: 1,
        })
        .execute(),
    );
    await expect(standing).rejects.toMatchObject({ code: 'KR006' });
  });

  it('keeps one live grant per member, and after a revoke only a new one', async () => {
    const { id } = await assistantGrant();
    await expect(assistantGrant()).rejects.toMatchObject({
      constraint: 'ux_access_grants_assistant',
    });
    await asMember((trx) =>
      trx
        .updateTable('access_grants')
        .set({ revoked_at: new Date(), revoked_by: ownerId })
        .where('id', '=', id)
        .execute(),
    );
    const unrevoked = asMember((trx) =>
      trx
        .updateTable('access_grants')
        .set({ revoked_at: null, revoked_by: null })
        .where('id', '=', id)
        .execute(),
    );
    await expect(unrevoked).rejects.toMatchObject({ code: 'KR005' });
    expect((await assistantGrant()).id).not.toBe(id);
  });
});
