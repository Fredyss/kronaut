import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  call,
  create,
  db,
  draft,
  insertAccount,
  internal,
  owner,
  ownerAuth,
  providers,
  SYSTEM,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
import { fillEvergreen } from './fill.ts';

const logger = pino({ level: 'silent' });
let test: TestDatabase;
let now = Temporal.Instant.from('2027-01-04T06:00:00Z');

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, logger, () => now);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function fill() {
  return fillEvergreen({ db, logger, providers, now: () => now });
}

describe('the audit log of an evergreen copy', () => {
  it('names the system when a request ends because its slot passed', async () => {
    await setPolicy({ mode: 'required', allow_self_approval: true });
    const channel = await insertAccount('eg-audit', workspaceId);
    const slots = [{ weekday: 1, time: '17:00' }];
    const queue = await call('PUT', `channels/${channel}/queue`, ownerAuth, {
      timezone: TZ,
      slots,
    });
    expect(queue.status).toBe(200);
    const post = await create(ownerAuth, draft(channel));
    expect((await call('PUT', `posts/${post.id}/evergreen`, ownerAuth)).status).toBe(200);
    await fill();
    now = Temporal.Instant.from('2027-01-04T16:30:00Z');
    await fill();
    const rows = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('audit_events as e')
        .innerJoin('evergreen_runs as r', 'r.copy_post_id', 'e.post_id')
        .innerJoin('approval_requests as a', 'a.id', 'e.approval_request_id')
        .select(['e.actor_kind', 'e.surface', 'e.args_summary', 'a.state'])
        .where('r.evergreen_post_id', '=', internal(post.id))
        .where('e.action', '=', 'post.approval_voided')
        .execute(),
    );
    expect(rows).toEqual([
      {
        actor_kind: 'system',
        surface: 'worker',
        args_summary: { void_reason: 'schedule_changed' },
        state: 'voided',
      },
    ]);
  });
});
