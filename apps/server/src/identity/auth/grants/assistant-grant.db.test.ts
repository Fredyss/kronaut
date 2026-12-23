import { randomBytes } from 'node:crypto';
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

function insert(trx: TenantDb, kind: string, scopes: string[]) {
  return trx
    .insertInto('access_grants')
    .values({
      workspace_id: workspaceId,
      kind,
      name: 'Assistant',
      sponsor_user_id: ownerId,
      scopes,
    })
    .returning('id')
    .executeTakeFirstOrThrow();
}

function assistantGrant(scopes = ['posts:draft']) {
  return asMember((trx) => insert(trx, 'internal_ai', scopes));
}

function token(trx: TenantDb, grantId: string) {
  return trx
    .insertInto('grant_tokens')
    .values({
      workspace_id: workspaceId,
      grant_id: grantId,
      kind: 'key',
      key_id: randomBytes(8).toString('hex'),
      token_hash: randomBytes(32),
      hash_key_version: 1,
    })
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

  it('keeps one live grant per member, and a new one after a revoke', async () => {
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
    expect((await assistantGrant()).id).not.toBe(id);
  });
});
