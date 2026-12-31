import { setTimeout } from 'node:timers/promises';
import type { ProviderError } from '@kronaut/core';
import { createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { wipeProfile } from '../../broker-steps/wipe/wipe.ts';
import { createUser, fake, fixture, setPaused } from '../../steps/publish/testing/harness.ts';
import { persistConnections } from '../channels/persist.ts';
import {
  all,
  clock,
  commentsOf,
  disconnect,
  type Live,
  live,
  network,
  owner,
  read,
  reply,
  SYSTEM,
  shown,
  startAudience,
  stateOf,
  stopAudience,
  thread,
  workspaceId,
} from './testing.ts';

let test: TestDatabase;
let post: Live;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAudience(test, 'ws-audience-read');
});

beforeEach(async () => {
  network.during = undefined;
  network.asked.length = 0;
  clock.now = Temporal.Now.instant();
  post = await live();
});

afterAll(async () => {
  await stopAudience();
  await test?.stop();
});

function set(table: string, assignments: ReturnType<typeof sql>, id: string) {
  return owner.withActor(SYSTEM, (trx) =>
    sql`update ${sql.table(table)} set ${assignments} where id = ${id}`.execute(trx),
  );
}

const later = (duration: Temporal.DurationLike) => {
  clock.now = clock.now.add(duration);
};

const minutesUntilNext = async () =>
  (((await stateOf(post))?.next_read_at?.getTime() ?? 0) - clock.now.epochMilliseconds) / 60_000;

const one = async () => {
  const [row] = await commentsOf(post);
  if (row === undefined) throw new Error('no comment is stored');
  return row;
};

describe('a complete read', () => {
  it('stores comments and the replies under them', async () => {
    const answer = thread('b', { own: true });
    expect(await read(post, all(thread('a', { replies: [reply('a1')] }), answer))).toBe('complete');
    const rows = await commentsOf(post);
    const byText = new Map(rows.map((row) => [row.body, row]));
    expect(byText.get('Text of a')).toMatchObject({
      own: false,
      remote_id: 'a',
      author_name: 'Name of a',
      parent_id: null,
      version: 1,
      done_at: null,
    });
    expect(byText.get('Text of a1')?.parent_id).toBe(byText.get('Text of a')?.id);
    expect(byText.get('Text of b')?.own).toBe(true);
    expect(await stateOf(post)).toMatchObject({
      last_outcome: 'complete',
      failures: 0,
      lease_id: null,
      more_on_network: false,
    });
    expect(Math.round(await minutesUntilNext())).toBe(60);
  });

  it('keeps a comment that is the same, and only notes that it was seen', async () => {
    await read(post, all(thread('a')));
    const before = await one();
    later({ hours: 1 });
    await read(post);
    const after = await one();
    expect(after).toMatchObject({ id: before.id, version: 1, changed_at: null });
    expect(after.seen_at.getTime() - before.seen_at.getTime()).toBe(3_600_000);
    expect(after.first_seen_at).toEqual(before.first_seen_at);
  });

  it('makes a comment new again when its text changed', async () => {
    await read(post, all(thread('a')));
    const { id } = await one();
    await set('audience_comments', sql`done_at = now()`, id);
    await read(post, all(thread('a', { text: 'Edited' })));
    expect(await one()).toMatchObject({ id, body: 'Edited', version: 2, done_at: null });
    expect((await one()).changed_at).not.toBeNull();
  });

  it('empties a comment that is missing, with everything that names its author', async () => {
    await read(post, all(thread('a'), thread('b', { replies: [reply('b1')] })));
    expect(await read(post, all(thread('b')))).toBe('complete');
    expect(await shown(post)).toEqual(['Text of b', 'gone', 'gone']);
    const gone = (await commentsOf(post)).filter((row) => row.emptied_at !== null);
    for (const row of gone) {
      expect(row).toMatchObject({
        remote_id: null,
        author_name: null,
        author_remote_id: null,
        body: null,
        written_at: null,
      });
    }
  });

  it('empties everything when the network shows no comments any more', async () => {
    await read(post, all(thread('a')));
    expect(await read(post, all())).toBe('complete');
    expect(await shown(post)).toEqual(['gone']);
  });

  it('fills a comment again that comes back, and leaves it done', async () => {
    await read(post, all(thread('a')));
    const { id } = await one();
    await set('audience_comments', sql`done_at = now()`, id);
    await read(post, all());
    await read(post, all(thread('a')));
    const back = await one();
    expect(back).toMatchObject({ id, body: 'Text of a', emptied_at: null, emptied_reason: null });
    expect(back.done_at).not.toBeNull();
  });

  it('leaves a comment empty that a member removed', async () => {
    await read(post, all(thread('a', { replies: [reply('a1')] })));
    const [first] = (await commentsOf(post)).filter((row) => row.parent_id === null);
    await set(
      'audience_comments',
      sql`emptied_at = now(), emptied_reason = 'removed'`,
      first?.id ?? '',
    );
    expect(await read(post, all(thread('a', { text: 'New', replies: [reply('a1')] })))).toBe(
      'complete',
    );
    expect(await shown(post)).toEqual(['Text of a1', 'removed']);
  });

  it('takes the text as plain text, in one normal form', async () => {
    await read(post, all(thread('a', { text: 'Cafe\u0301\u0000 <b>x</b>' })));
    expect((await one()).body).toBe('Café <b>x</b>');
  });

  it('cuts a pile of marks and a long text before it stores them', async () => {
    const pile = (length: number) => `x${'\u0325'.repeat(length)}y`;
    const long = { ...reply('b', 'z'.repeat(20_000)), authorName: pile(150) };
    await read(post, all(thread('a', { text: pile(9000), replies: [long] })));
    const rows = await commentsOf(post);
    const [first, second] = ['a', 'b'].map((id) => rows.find((row) => row.remote_id === id));
    expect(first?.body).toBe(pile(10));
    expect(second?.author_name).toBe(pile(10));
    expect(second?.body).toHaveLength(10_000);
  });

  it('keeps a text within the limit that normalizing makes longer', async () => {
    await read(post, all(thread('a', { text: '\u0958'.repeat(10_000) })));
    expect((await one()).body).toHaveLength(10_000);
  });

  it('counts a comment once when the network returns it on two pages', async () => {
    await read(post, all(thread('a'), thread('a')));
    expect(await commentsOf(post)).toHaveLength(1);
  });
});

describe('a read that is cut off', () => {
  it('empties only what it would have shown', async () => {
    const [old, edge, fresh] = [
      thread('old', { minute: 1 }),
      thread('edge', { minute: 2 }),
      thread('fresh', { minute: 3 }),
    ];
    await read(post, all(old, edge, fresh, thread('top', { minute: 4 })));
    const cut = { threads: [thread('top', { minute: 4 }), edge], more: true };
    expect(await read(post, cut)).toBe('complete');
    expect(await shown(post)).toEqual(['Text of edge', 'Text of old', 'Text of top', 'gone']);
    expect((await stateOf(post))?.more_on_network).toBe(true);
  });

  it('empties no reply under a comment whose replies did not all come', async () => {
    await read(post, all(thread('a', { replies: [reply('a1'), reply('a2')] })));
    await read(post, all(thread('a', { replies: [reply('a2')], moreReplies: true })));
    expect(await shown(post)).toEqual(['Text of a', 'Text of a1', 'Text of a2']);
  });

  it('remembers the restore epoch only where everything came', async () => {
    await read(post, all(thread('whole'), thread('cut', { moreReplies: true })));
    const rows = await commentsOf(post);
    const epochs = Object.fromEntries(rows.map((row) => [row.remote_id, row.covered_epoch]));
    expect(epochs.whole).not.toBeNull();
    expect(epochs.cut).toBeNull();
  });
});

describe('a partial read', () => {
  it('stores what came, empties nothing and is tried again soon', async () => {
    await read(post, all(thread('a'), thread('b')));
    const complete = (await stateOf(post))?.last_complete_at;
    later({ hours: 1 });
    const stoppedBy: ProviderError = { kind: 'transient' };
    expect(await read(post, { threads: [thread('b'), thread('c')], more: true, stoppedBy })).toBe(
      'partial',
    );
    expect(await shown(post)).toEqual(['Text of a', 'Text of b', 'Text of c']);
    expect(await stateOf(post)).toMatchObject({
      last_outcome: 'partial',
      failures: 1,
      last_complete_at: complete,
    });
    expect(Math.round(await minutesUntilNext())).toBe(15);
  });

  it('waits as long as the network asks', async () => {
    const resetAt = clock.now.add({ minutes: 50 });
    const stoppedBy: ProviderError = { kind: 'rate_limited', scope: 'account', resetAt };
    expect(await read(post, { threads: [thread('a')], more: true, stoppedBy })).toBe(
      'rate_limited',
    );
    expect(await shown(post)).toEqual(['Text of a']);
    expect(Math.round(await minutesUntilNext())).toBe(50);
  });
});

describe('a read that fails', () => {
  beforeEach(async () => {
    await read(post, all(thread('a')));
    network.asked.length = 0;
  });

  it.each([
    [{ kind: 'transient', code: 'http_503' }, 'failed'],
    [{ kind: 'ambiguous', message: 'no answer' }, 'failed'],
    [{ kind: 'permanent', code: 'invalid_parameter' }, 'failed'],
    [{ kind: 'permanent', code: 'comments_permission_missing' }, 'reconnect'],
  ] as [ProviderError, string][])(
    'after %o keeps the comments and says %s',
    async (error, outcome) => {
      expect(await read(post, error)).toBe(outcome);
      expect(await shown(post)).toEqual(['Text of a']);
      expect(await stateOf(post)).toMatchObject({ last_outcome: outcome, failures: 1 });
      expect(Math.round(await minutesUntilNext())).toBe(15);
    },
  );

  it('waits twice as long after each failure, never longer than the normal time', async () => {
    const waits: number[] = [];
    for (let n = 0; n < 4; n++) {
      await read(post, { kind: 'transient' });
      waits.push(Math.round(await minutesUntilNext()));
    }
    expect(waits).toEqual([15, 30, 60, 60]);
  });

  it('never waits longer than the network may ask', async () => {
    const resetAt = clock.now.add({ hours: 300 });
    expect(await read(post, { kind: 'rate_limited', scope: 'account', resetAt })).toBe(
      'rate_limited',
    );
    expect(Math.round(await minutesUntilNext())).toBe(12 * 60);
  });

  it('empties everything and stops when the post is gone on the network', async () => {
    expect(await read(post, { kind: 'permanent', code: 'not_found' })).toBe('post_gone');
    expect(await shown(post)).toEqual(['post_gone']);
    expect(await stateOf(post)).toMatchObject({ last_outcome: 'post_gone', next_read_at: null });
  });

  it('flags a channel whose access was taken back', async () => {
    expect(await read(post, { kind: 'auth_revoked' })).toBe('failed');
    const account = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('social_accounts')
        .select('status')
        .where('id', '=', post.accountId)
        .executeTakeFirstOrThrow(),
    );
    expect(account.status).not.toBe('active');
    expect(await read(post)).toBe('skipped');
  });
});

describe('a credential that ran out', () => {
  const issued = { credentials: { token: 'new' }, grantedScopes: [] };

  it('is renewed once, then the comments are read', async () => {
    fake.scriptRefresh({ kind: 'issue', issued });
    expect(await read(post, { kind: 'auth_expired' }, all(thread('a')))).toBe('complete');
    expect(network.asked.map(({ credentials }) => credentials)).toEqual([
      { token: 'fake-token' },
      { token: 'new' },
    ]);
  });

  it('is not renewed while publishing is paused', async () => {
    await setPaused(true);
    const before = fake.refreshes.length;
    try {
      expect(await read(post, { kind: 'auth_expired' })).toBe('failed');
    } finally {
      await setPaused(false);
    }
    expect(fake.refreshes).toHaveLength(before);
    expect(network.asked).toHaveLength(1);
  });

  it('counts as a failed read when the new one is refused too', async () => {
    fake.scriptRefresh({ kind: 'issue', issued });
    expect(await read(post, { kind: 'auth_expired' })).toBe('failed');
    expect(network.asked).toHaveLength(2);
  });
});

describe('a read whose post changed on the way', () => {
  it('stores nothing after the post was deleted', async () => {
    network.during = () => set('posts', sql`deleted_at = now()`, post.postId);
    expect(await read(post, all(thread('a')))).toBe('dropped');
    expect(await commentsOf(post)).toEqual([]);
    expect(await read(post)).toBe('skipped');
  });

  it('stores nothing after the channel was disconnected', async () => {
    network.during = () => set('social_accounts', sql`status = 'disconnected'`, post.accountId);
    expect(await read(post, all(thread('a')))).toBe('dropped');
    expect(await commentsOf(post)).toEqual([]);
  });

  it('stores nothing once its lease ran out', async () => {
    network.during = async () => later({ minutes: 3 });
    expect(await read(post, all(thread('a')))).toBe('dropped');
    expect(await commentsOf(post)).toEqual([]);
  });
});

describe('which posts are read', () => {
  it('reads a post once at a time', async () => {
    let second = '';
    network.during = async () => {
      network.during = undefined;
      second = await read(post);
    };
    expect(await read(post, all(thread('a')))).toBe('complete');
    expect(second).toBe('busy');
  });

  it('skips a post that is live for longer than 30 days', async () => {
    later({ hours: 31 * 24 });
    expect(await read(post)).toBe('skipped');
    expect(network.asked).toEqual([]);
  });

  it('asks for the id in the record of the send, not for the one on the destination', async () => {
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await sql`
        update post_destinations set remote_id = 'other' where id = ${post.destinationId}
      `.execute(trx);
    });
    await read(post);
    expect(network.asked.map(({ remoteId }) => remoteId)).toEqual([post.remoteId]);
  });
});

async function reconnect({ accountId }: Live): Promise<string[]> {
  const account = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('social_accounts')
      .select(['provider', 'provider_account_id', 'provider_app_id', 'account_kind'])
      .where('id', '=', accountId)
      .executeTakeFirstOrThrow(),
  );
  const target = {
    workspaceId,
    userId: await createUser(`reconnects-${accountId}`),
    provider: account.provider,
    providerAppId: account.provider_app_id ?? '',
    clientKeyId: null,
    credentialKind: 'oauth',
    requestId: 'request',
  } as const;
  const again = {
    providerAccountId: account.provider_account_id,
    displayName: 'Again',
    accountKind: account.account_kind,
    credentials: { accessToken: 'new' },
    grantedScopes: [],
  };
  const broker = createDatabase({ connectionString: test.brokerUrl });
  try {
    return await broker.withTenant(workspaceId, SYSTEM, (trx) =>
      persistConnections(trx, fixture.keyring, target, [again]),
    );
  } finally {
    await broker.destroy();
  }
}

describe('a read that can’t be stored', () => {
  it('counts as failed, so the post waits before the next try', async () => {
    await owner.withActor(SYSTEM, (trx) =>
      sql`alter table audience_comments add constraint broken check (body <> 'boom')`.execute(trx),
    );
    try {
      await expect(read(post, all(thread('a', { text: 'boom' })))).rejects.toThrow();
    } finally {
      await owner.withActor(SYSTEM, (trx) =>
        sql`alter table audience_comments drop constraint broken`.execute(trx),
      );
    }
    expect(await stateOf(post)).toMatchObject({
      last_outcome: 'failed',
      lease_id: null,
      failures: 1,
    });
    expect(await minutesUntilNext()).toBe(15);
  });
});

describe('a channel that is connected again', () => {
  it.each([
    ['refused', 'comments_permission_missing', 'reconnect'],
    ['taken for gone', 'not_found', 'post_gone'],
  ])('has a post that was %s read again at once', async (_, code, outcome) => {
    expect(await read(post, { kind: 'permanent', code })).toBe(outcome);
    expect(await reconnect(post)).toEqual([post.accountId]);
    expect(await stateOf(post)).toMatchObject({
      last_outcome: null,
      next_read_at: null,
      failures: 0,
    });
    expect(await read(post, all(thread('a')))).toBe('complete');
    expect(await shown(post)).toEqual(['Text of a']);
  });

  it('keeps the wait the network asked for, and other channels as they are', async () => {
    const other = await live();
    const resetAt = clock.now.add({ minutes: 40 });
    await read(post, { kind: 'rate_limited', scope: 'account', resetAt });
    await read(other, { kind: 'permanent', code: 'comments_permission_missing' });
    await reconnect(post);
    expect((await stateOf(post))?.last_outcome).toBe('rate_limited');
    expect((await stateOf(other))?.last_outcome).toBe('reconnect');
  });

  it.each([
    ['after a complete read', () => all(thread('a'))],
    [
      'after a wait the network asked for',
      () => ({ kind: 'rate_limited', scope: 'account', resetAt: clock.now }) as const,
    ],
  ])('drops a refusal of the old sign-in that comes in later, %s', async (_, first) => {
    const before = await read(post, first());
    network.during = () => reconnect(post);
    const late = { kind: 'permanent', code: 'comments_permission_missing' } as const;
    expect(await read(post, late)).toBe('dropped');
    const kept = before === 'rate_limited' ? before : null;
    expect((await stateOf(post))?.last_outcome).toBe(kept);
  });

  it('is waited for before a read takes the credential', async () => {
    const locked = Promise.withResolvers<void>();
    const connected = Promise.withResolvers<void>();
    const connecting = owner.withActor(SYSTEM, async (trx) => {
      await sql`select from social_accounts where id = ${post.accountId} for update`.execute(trx);
      locked.resolve();
      await connected.promise;
    });
    await locked.promise;
    const reading = read(post);
    await setTimeout(300);
    const askedBefore = network.asked.length;
    connected.resolve();
    await connecting;
    expect(askedBefore).toBe(0);
    expect(await reading).toBe('complete');
  });
});

describe('a channel that goes', () => {
  it('takes its comments along when a person disconnects it', async () => {
    const other = await live();
    await read(post, all(thread('a', { replies: [reply('b')] })));
    await read(other, all(thread('c')));
    expect(await disconnect(post)).toBe('disconnected');
    expect(await shown(post)).toEqual(['channel_wiped', 'channel_wiped']);
    expect((await one()).author_name).toBeNull();
    expect(await shown(other)).toEqual(['Text of c']);
    expect(await read(post)).toBe('skipped');
  });

  it('takes them along when its data is wiped, as after a request to Meta', async () => {
    await read(post, all(thread('a')));
    const broker = createDatabase({ connectionString: test.brokerUrl });
    try {
      const { accountId } = post;
      await broker.withTenant(workspaceId, SYSTEM, (trx) =>
        wipeProfile(trx, { workspaceId, accountId }),
      );
    } finally {
      await broker.destroy();
    }
    expect(await shown(post)).toEqual(['channel_wiped']);
  });
});
