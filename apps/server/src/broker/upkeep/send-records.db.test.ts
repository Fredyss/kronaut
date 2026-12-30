import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { askBroker } from '../../base/broker/ask.ts';
import {
  broker,
  create,
  draft,
  internal,
  owner,
  ownerAuth,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { insertSend, type SeededSend } from '../../records/sends/testing.ts';

let test: TestDatabase;
let destinationId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

const DAY = 86_400;

beforeEach(async () => {
  const post = await create(ownerAuth, draft());
  await owner.withActor(SYSTEM, async (trx) => {
    await trx.deleteFrom('destination_sends').execute();
    const row = await trx
      .selectFrom('post_destinations')
      .select('id')
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow();
    destinationId = row.id;
  });
});

function send(state: SeededSend['state'], days: number, position = 0): Promise<string> {
  return owner.withActor(SYSTEM, (trx) =>
    insertSend(trx, destinationId, { position, state, sentSecondsAgo: days * DAY }),
  );
}

function orphan() {
  return owner.withActor(SYSTEM, (trx) =>
    trx.deleteFrom('post_destinations').where('id', '=', destinationId).execute(),
  );
}

function records() {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_sends')
      .select(['position', 'state', 'rendered_text', 'settings', 'media'])
      .where('destination_id', '=', destinationId)
      .orderBy('position')
      .execute(),
  );
}

const tidy = () => askBroker(broker, 'workspace.tidy', { workspaceId });
const EMPTIED = { rendered_text: null, settings: null, media: null };

describe('send records in the daily clean-up', () => {
  it('stay whole while their destination exists', async () => {
    await send('confirmed', 200);
    await send('open', 200, 1);
    expect(await tidy()).toMatchObject({ sendRecords: 0, sendContents: 0, resends: 0 });
    expect(await records()).toMatchObject([
      { rendered_text: 'sent text' },
      { rendered_text: 'sent text' },
    ]);
  });

  it('go 180 days after the last send once the post is deleted', async () => {
    await send('confirmed', 181);
    await send('open', 181, 1);
    await send('confirmed', 179, 2);
    await orphan();
    expect(await tidy()).toMatchObject({ sendRecords: 2 });
    expect(await records()).toMatchObject([{ position: 2, state: 'confirmed' }]);
  });

  it('go at once when nothing was ever sent', async () => {
    await owner.withActor(SYSTEM, (trx) =>
      sql`insert into destination_sends (workspace_id, destination_id, position, role, social_account_id,
            provider, publish_type, state, basis)
          select workspace_id, id, 0, 'main', social_account_id, provider, publish_type, 'ready', 'new'
            from post_destinations where id = ${destinationId}`.execute(trx),
    );
    await orphan();
    expect(await tidy()).toMatchObject({ sendRecords: 1 });
    expect(await records()).toEqual([]);
  });

  it('lose what they said once the post is deleted, an open one after 7 days', async () => {
    await send('confirmed', 0);
    await send('open', 6, 1);
    await send('open', 8, 2);
    await orphan();
    expect(await tidy()).toMatchObject({ sendRecords: 0, sendContents: 2 });
    expect(await records()).toMatchObject([
      { state: 'confirmed', ...EMPTIED },
      { state: 'open', rendered_text: 'sent text' },
      { state: 'open', ...EMPTIED },
    ]);
    expect(await tidy()).toMatchObject({ sendContents: 0 });
  });

  it('lose a prepared re-send that belongs to an earlier send', async () => {
    const current = await send('open', 1);
    await send('open', 1, 1);
    await owner.withActor(SYSTEM, async (trx) => {
      for (const [position, sendId] of [current, randomUUID()].entries()) {
        await sql`insert into destination_resends (workspace_id, destination_id, position, send_id, run_id, settings,
              media, content_hash, frozen_at, rendered_text, rendered_sha256)
            values (${workspaceId}, ${destinationId}, ${position}, ${sendId}, gen_random_uuid(), '{}', '[]',
              sha256('a'), now(), 'next', sha256('next'))`.execute(trx);
      }
    });
    expect(await tidy()).toMatchObject({ resends: 1 });
    const left = await owner.withActor(SYSTEM, (trx) =>
      trx.selectFrom('destination_resends').select('send_id').execute(),
    );
    expect(left).toEqual([{ send_id: current }]);
  });
});
