import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  call,
  create,
  db,
  draft,
  internal,
  owner,
  ownerAuth,
  providers,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  TZ,
} from '../../flow/posts/testing.ts';
import { insertSend } from '../../records/sends/testing.ts';
import { decided, openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { advanceSeries } from './advance.ts';

const logger = pino({ level: 'silent' });
const now = Temporal.Instant.from('2055-01-04T06:00:00Z');
const SLOT = { mode: 'instant', scheduleLocal: '2055-01-05T09:00', scheduleTz: TZ };
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: true });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function answered(response: Response): Promise<PostDto> {
  expect(response.status).toBe(200);
  return (await response.json()) as PostDto;
}

async function seriesState(post: PostDto) {
  const response = await call('GET', `series/${post.seriesId}`, ownerAuth);
  return (await response.json()) as { state: string; stateReason: string | null };
}

it('waits for a person when its next post may already be live, and goes on after that', async () => {
  const post = await create(ownerAuth, draft());
  await owner.withActor(SYSTEM, async (trx) => {
    const { id } = await trx
      .selectFrom('post_destinations')
      .select('id')
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow();
    await insertSend(trx, id, { state: 'open' });
  });
  const { mode: _mode, ...schedule } = SLOT;
  const asked = await requested(post, { schedule, repeat: { freq: 'daily' } });
  await decided(await openRequestOf(asked), 'approve', ownerAuth);
  const advance = () => advanceSeries({ db, logger, providers, now: () => now });

  await advance();
  expect(await seriesState(asked)).toMatchObject({
    state: 'paused',
    stateReason: 'advance_failed',
  });
  expect((await scheduleCall(asked, SLOT)).status).toBe(422);
  await answered(await scheduleCall(asked, { ...SLOT, acknowledgeDuplicate: true }));
  await call('POST', `series/${asked.seriesId}/resume`, ownerAuth);
  await advance();
  expect(await seriesState(asked)).toMatchObject({ state: 'active', stateReason: null });
});
