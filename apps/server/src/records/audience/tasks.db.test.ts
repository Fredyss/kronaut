import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BrokerClient } from '../../base/broker/client.ts';
import {
  all,
  audienceDeps,
  clock,
  type Live,
  live,
  network,
  owner,
  read,
  SYSTEM,
  shown,
  startAudience,
  stopAudience,
  thread,
  workspaceId,
} from '../../broker/audience/testing.ts';
import { setPaused } from '../../steps/publish/testing/harness.ts';
import { emptyAudience } from './expire.ts';
import { audienceCheckTask, readAudiences } from './read-task.ts';

let test: TestDatabase;
let post: Live;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAudience(test, 'ws-audience-tasks');
});

// Posts of earlier tests are deleted, so each test sees only its own.
beforeEach(async () => {
  await change(sql`posts`, sql`deleted_at = now()`, sql`deleted_at is null`);
  network.during = undefined;
  clock.now = Temporal.Now.instant();
  post = await live();
  network.asked.length = 0;
});

afterAll(async () => {
  await stopAudience();
  await test?.stop();
});

function change(
  table: ReturnType<typeof sql>,
  set: ReturnType<typeof sql>,
  where: ReturnType<typeof sql>,
) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update ${table} set ${set} where ${where}`.execute(trx),
  );
}

const channel = (set: ReturnType<typeof sql>) =>
  change(sql`social_accounts`, set, sql`id = ${post.accountId}`);

const later = (duration: Temporal.DurationLike) => {
  clock.now = clock.now.add(duration);
};

const run = async (broker?: BrokerClient) => JSON.parse(await readAudiences(audienceDeps(broker)));
const askedFor = () => network.asked.map(({ remoteId }) => remoteId);

function check(payload: unknown): unknown {
  return audienceCheckTask(audienceDeps())(payload, {} as never);
}

describe('the reading task', () => {
  it('reads a live post at once, then when its next time has come', async () => {
    await run();
    await run();
    expect(askedFor()).toEqual([post.remoteId]);
    later({ minutes: 61 });
    expect(await run()).toMatchObject({ read: 1, failed: 0 });
    expect(askedFor()).toHaveLength(2);
  });

  it.each([
    ['was deleted', () => change(sql`posts`, sql`deleted_at = now()`, sql`id = ${post.postId}`)],
    ['is on a channel that has to reconnect', () => channel(sql`status = 'needs_reauth'`)],
    ['is on a channel without the permission', () => channel(sql`capabilities = '{}'`)],
  ])('leaves out a post that %s', async (_, prepare) => {
    await prepare();
    expect(await run()).toMatchObject({ read: 0 });
  });

  it('leaves out a post after 30 days, and one that is gone on the network', async () => {
    const gone = await live();
    await read(gone, { kind: 'permanent', code: 'not_found' });
    network.asked.length = 0;
    later({ hours: 24 });
    await run();
    expect(askedFor()).toEqual([post.remoteId]);
    later({ hours: 30 * 24 });
    await run();
    expect(askedFor()).toHaveLength(1);
  });

  it.each([
    [
      'rate_limited',
      () => ({ kind: 'rate_limited', scope: 'account', resetAt: clock.now.add({ minutes: 40 }) }),
    ],
    ['reconnect', () => ({ kind: 'permanent', code: 'comments_permission_missing' })],
  ] as [string, () => ProviderError][])(
    'stops a channel after %s, not the others',
    async (_, error) => {
      const same = await live({ accountId: post.accountId });
      const other = await live();
      network.answers.set(post.remoteId, [error()]).set(same.remoteId, [error()]);
      await run();
      expect(askedFor()).toHaveLength(2);
      expect(askedFor()).toContain(other.remoteId);
    },
  );

  it('leaves a whole channel alone for as long as the network asked', async () => {
    const same = await live({ accountId: post.accountId });
    const resetAt = clock.now.add({ minutes: 40 });
    await read(post, { kind: 'rate_limited', scope: 'account', resetAt });
    network.asked.length = 0;
    await run();
    expect(askedFor()).toEqual([]);
    network.answers.delete(post.remoteId);
    later({ minutes: 41 });
    await run();
    expect(askedFor().sort()).toEqual([post.remoteId, same.remoteId].sort());
  });

  it('lets one unreadable post pass, and stops the channel after a second one', async () => {
    const posts = [post];
    for (let n = 0; n < 3; n++) posts.push(await live({ accountId: post.accountId }));
    const other = await live();
    const broken: ProviderError = { kind: 'transient', detail: 'http_500' };
    for (const { remoteId } of posts) network.answers.set(remoteId, [broken]);
    expect(await run()).toMatchObject({ read: 3, stopped: 1, failed: 0 });
    expect(askedFor()).toContain(other.remoteId);
    for (const { remoteId } of posts) network.answers.delete(remoteId);
  });

  it('goes on with the next channel when reading one throws, and counts it', async () => {
    const other = await live();
    const real = audienceDeps().broker;
    const broker: BrokerClient = {
      call: (async (action: never, input: { destinationId?: string }) => {
        if (input.destinationId === other.destinationId) throw new Error('secret text');
        return await real.call(action, input as never);
      }) as BrokerClient['call'],
    };
    await expect(run(broker)).rejects.toThrow(
      JSON.stringify({ read: 1, stopped: 0, failed: 1, late: 0 }),
    );
    expect(askedFor()).toEqual([post.remoteId]);
  });

  it('ends after 10 minutes and leaves the rest to the next run', async () => {
    await live();
    const real = audienceDeps().broker;
    const slow: BrokerClient = {
      call: async (action, input) => {
        const answer = await real.call(action, input);
        if (action === 'audience.read') later({ minutes: 10 });
        return answer;
      },
    };
    expect(await run(slow)).toMatchObject({ read: 1, late: 1 });
    expect(await run()).toMatchObject({ read: 1, late: 0 });
    expect(new Set(askedFor()).size).toBe(2);
  });

  it('goes on while publishing is paused', async () => {
    await setPaused(true);
    try {
      expect(await run()).toMatchObject({ read: 1 });
    } finally {
      await setPaused(false);
    }
  });

  it('reads nothing while the broker is down', async () => {
    const down: BrokerClient = { call: async () => ({ kind: 'not_started' }) };
    expect(await run(down)).toEqual({ broker: 'down' });
  });

  it('empties what a restore brought back before it reads', async () => {
    await read(post, all(thread('a')));
    later({ hours: 49 });
    let before: (string | null)[] = [];
    network.during = async () => {
      before = await shown(post);
    };
    await run();
    expect(before).toEqual(['not_seen']);
  });
});

describe('the check a person asks for', () => {
  it('reads every live post of that channel, also when its time has not come', async () => {
    const same = await live({ accountId: post.accountId });
    await live();
    await read(post);
    network.asked.length = 0;
    await check({ workspaceId, accountId: post.accountId });
    expect(askedFor().sort()).toEqual([post.remoteId, same.remoteId].sort());
  });

  it('reads the posts it can before those that failed last time', async () => {
    const broken = [
      await live({ accountId: post.accountId }),
      await live({ accountId: post.accountId }),
    ];
    await read(post);
    for (const one of broken) await read(one, { kind: 'permanent', code: 'graph_error' });
    network.asked.length = 0;
    await check({ workspaceId, accountId: post.accountId });
    expect(askedFor()[0]).toBe(post.remoteId);
    expect(askedFor()).toHaveLength(3);
  });

  it('reads nothing for a payload it cannot read', async () => {
    await check({ workspaceId });
    expect(askedFor()).toEqual([]);
  });
});

describe('the emptying task', () => {
  const empty = async () => JSON.parse(await emptyAudience(audienceDeps()));

  it('empties a comment before 48 hours have passed without a read that showed it', async () => {
    await read(post, all(thread('a')));
    later({ hours: 45 });
    expect(await empty()).toMatchObject({ emptied: 0 });
    later({ hours: 2 });
    expect(await empty()).toMatchObject({ emptied: 1 });
    expect(await shown(post)).toEqual(['not_seen']);
  });

  it('goes on while publishing is paused', async () => {
    await read(post, all(thread('a')));
    later({ hours: 47 });
    await setPaused(true);
    try {
      expect(await empty()).toMatchObject({ emptied: 1 });
    } finally {
      await setPaused(false);
    }
  });

  it('fills a comment again when a later read shows it', async () => {
    await read(post, all(thread('a')));
    later({ hours: 47 });
    await empty();
    await read(post, all(thread('a')));
    expect(await shown(post)).toEqual(['Text of a']);
  });
});
