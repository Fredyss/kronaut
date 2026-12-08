import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  CLI,
  call,
  create,
  draft,
  errorOf,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function seriesWithoutOccurrence(): Promise<PostDto> {
  const post = await create(ownerAuth, draft());
  const repeat = { freq: 'daily' };
  const local = inMinutes(24 * 60);
  const response = await scheduleCall(post, {
    mode: 'instant',
    scheduleLocal: local,
    scheduleTz: TZ,
    repeat,
  });
  expect(response.status).toBe(200);
  const scheduled = (await response.json()) as PostDto;
  const deleted = await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('posts')
      .set({ deleted_at: new Date() })
      .where('id', '=', internal(scheduled.id))
      .executeTakeFirstOrThrow(),
  );
  expect(deleted.numUpdatedRows).toBe(1n);
  return scheduled;
}

describe('reading a series with no live occurrence', () => {
  it('refuses a scoped grant but not a workspace-wide one', async () => {
    const post = await seriesWithoutOccurrence();
    const accounts = post.destinations.map((destination) => destination.accountId);
    const scoped = await insertGrant({ scopes: ['posts:read'], accounts });
    const refused = await call('GET', `series/${post.seriesId}`, scoped);
    expect(refused.status).toBe(403);
    expect(await errorOf(refused)).toMatchObject({
      code: 'forbidden',
      details: [{ path: 'authorization', code: 'out_of_scope' }],
    });
    const wide = await insertGrant({ scopes: ['posts:read'] });
    expect((await call('GET', `series/${post.seriesId}`, wide)).status).toBe(200);
  });
});
