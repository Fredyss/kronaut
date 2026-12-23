import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  expectError,
  insertTestGrant,
  loginAs,
  randomGrantToken,
} from '../../base/http/testing.ts';
import {
  accountA,
  accountB,
  CLI,
  owner,
  ownerId,
  processingMedia,
  SYSTEM,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { assign, newBrand } from '../../steps/brands/testing.ts';
import type { Cost, FailureReason } from './model/model.ts';
import { FAKE_COST, FAKE_MOST, proposing } from './testing/fake-model.ts';
import {
  type AssistantInstance,
  ageRuns,
  answerOf,
  brief,
  detailOf,
  forgetRuns,
  grantKey,
  instance,
  member,
  monthKey,
  optIn,
  ownerCookie,
  propose,
  rewrite,
  runs,
  spent,
  startAssistant,
  type TestMember,
} from './testing/rig.ts';

const PROPOSED = {
  status: 'proposed',
  proposals: [
    {
      text: 'A new post',
      channelTexts: [],
      altTexts: [],
      suggestedAt: null,
      warnings: {
        hiddenCharacters: 0,
        hiddenText: null,
        textDirection: false,
        links: [],
        unknownLinks: [],
        unknownContacts: [],
      },
    },
  ],
};

let test: TestDatabase;
let server: AssistantInstance;
let restricted: TestMember;
let viewer: TestMember;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAssistant(test);
  restricted = await member('restricted', { onlyChannels: [accountA] });
  viewer = await member('asking-viewer', { role: 'viewer' });
});

beforeEach(async () => {
  await forgetRuns();
  await optIn();
  server = instance();
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function ask(change: object = {}) {
  return propose(server, brief([accountA], change));
}

describe('a call that answers', () => {
  it('gives the proposals, keeps the answer and counts the real cost', async () => {
    expect(await answerOf(await ask())).toEqual(PROPOSED);
    expect(await runs()).toMatchObject([
      {
        user_id: ownerId,
        state: 'done',
        answer: PROPOSED,
        reserved_micro_usd: String(FAKE_MOST),
        cost_micro_usd: String(FAKE_COST.microUsd),
        model: 'fake-model',
      },
    ]);
    expect(await spent()).toBe(FAKE_COST.microUsd);
  });

  it('rewrites a text for one channel', async () => {
    server.model.reply = () => ({ answer: { text: 'Shorter' }, cost: FAKE_COST, cause: '' });
    const body = { text: 'A long text', writtenForChannelIds: [accountB], channelId: accountA };
    const answer = await answerOf(await rewrite(server, body));
    expect(answer).toMatchObject({ status: 'proposed', proposals: [{ text: 'Shorter' }] });
  });

  it.each(['brief', 'rewrite'])(
    'writes who asked with a %s into the audit log, and no text',
    async (kind) => {
      const text = { text: 'canary-text', writtenForChannelIds: [accountA], channelId: accountA };
      await (kind === 'brief' ? ask({ brief: 'canary-text' }) : rewrite(server, text));
      const [run] = await runs();
      const [row] = await owner.withActor(SYSTEM, (trx) =>
        trx
          .selectFrom('audit_events')
          .selectAll()
          .where('action', '=', 'assistant.asked')
          .where('resource_id', '=', run?.id ?? '')
          .execute(),
      );
      expect(row).toMatchObject({
        actor_kind: 'user',
        actor_id: ownerId,
        args_summary: { kind, brand_id: null, channels: 1 },
      });
      expect(JSON.stringify(row)).not.toContain('canary-text');
    },
  );
});

describe('a call that fails', () => {
  const full = FAKE_MOST;
  const real = FAKE_COST.microUsd;

  it.each<[FailureReason, Cost, number]>([
    ['declined', FAKE_COST, real],
    ['too_much', FAKE_COST, real],
    ['unusable', FAKE_COST, real],
    ['not_working', 'nothing', 0],
    ['busy', 'nothing', 0],
    ['busy', 'unknown', full],
    ['too_much', 'unknown', full],
  ])('says %s with cost %j', async (reason, cost, month) => {
    server.model.reply = () => ({ reason, cost, cause: 'test' });
    expect(await answerOf(await ask())).toEqual({ status: 'failed', reason });
    expect(await spent()).toBe(month);
    expect(await runs()).toMatchObject([{ state: 'failed', cost_micro_usd: String(month) }]);
  });

  it.each<[string, unknown]>([
    ['another shape', { proposals: [] }],
    ['no post', { posts: [] }],
    ['more posts than asked', { posts: [{ text: 'a' }, { text: 'b' }] }],
  ])('is unusable with %s, at the real cost', async (_, answer) => {
    server.model.reply = () => ({ answer, cost: FAKE_COST, cause: 'answered' });
    expect(await answerOf(await ask())).toEqual({ status: 'failed', reason: 'unusable' });
    expect(await spent()).toBe(real);
  });

  it('keeps the full amount after an unexpected exception', async () => {
    server.model.reply = () => Promise.reject(new Error('canary-exception'));
    expect(await answerOf(await ask())).toEqual({ status: 'failed', reason: 'busy' });
    expect(await spent()).toBe(full);
    expect(server.logs.join('')).not.toContain('canary-exception');
  });

  it('counts more than the reserved amount when the AI company says so, and logs an error', async () => {
    const cost = { microUsd: FAKE_MOST + 1, tokens: { input: 1, output: 1 } };
    server.model.reply = () => ({ reason: 'declined', cost, cause: 'stopped' });
    await answerOf(await ask());
    expect(await spent()).toBe(FAKE_MOST + 1);
    expect(server.logs.join('')).toContain('"level":50');
  });

  it('tells the operator when the AI company refuses the key', async () => {
    server.model.reply = () => ({ reason: 'not_working', cost: 'nothing', cause: 'http_401' });
    await answerOf(await ask());
    expect(server.logs.find((line) => line.includes('http_401'))).toContain('"level":50');
  });

  it('leaves the run open and the full amount when the end cannot be stored', async () => {
    server.model.reply = async (asked, signal) => {
      await owner.withActor(CLI, (trx) =>
        sql`revoke update on assistant_runs from kronaut_app`.execute(trx),
      );
      return await proposing({ text: 'canary-answer' })(asked, signal);
    };
    try {
      await expectError(await ask(), 500, 'internal');
    } finally {
      await owner.withActor(CLI, (trx) =>
        sql`grant update on assistant_runs to kronaut_app`.execute(trx),
      );
    }
    expect(await runs()).toMatchObject([{ state: 'running', answer: null }]);
    expect(await spent()).toBe(full);
    expect(server.logs.join('')).not.toContain('canary-answer');
  });

  it('corrects the month in which the call began', async () => {
    let now = Temporal.Instant.from('2027-01-31T23:59:30Z');
    const late = instance({ clock: () => now });
    late.model.reply = (asked, signal) => {
      now = Temporal.Instant.from('2027-02-01T00:00:30Z');
      return proposing()(asked, signal);
    };
    const login = await loginAs(late.app, 'owner');
    await answerOf(await propose(late, brief([accountA]), { auth: login }));
    expect(await spent('app:assistant:2027-01')).toBe(real);
    expect(await spent('app:assistant:2027-02')).toBeNull();
  });
});

describe('a request that makes no run', () => {
  async function refused(response: Promise<Response>) {
    const result = await detailOf(await response);
    expect(await runs()).toEqual([]);
    expect(await spent()).toBeNull();
    expect(server.model.asked).toEqual([]);
    return result;
  }

  it.each<[string, object]>([
    ['no brief', { brief: ' \n' }],
    ['a brief that is too long', { brief: 'a'.repeat(4_001) }],
    ['no post', { posts: 0 }],
    ['eight posts', { posts: 8 }],
    ['a channel twice', { channelIds: ['acc_1', 'acc_1'] }],
    ['no channel', { channelIds: [] }],
    ['7 posts for 3 channels', { posts: 7, channelIds: ['acc_1', 'acc_2', 'acc_3'] }],
    ['a brief that nobody can see', { brief: ' \u200B\u2060 ' }],
    ['five images', { mediaIds: ['1', '2', '3', '4', '5'] }],
    ['a field it does not know', { tools: [] }],
  ])('answers 400 for %s', async (_, change) => {
    expect((await refused(ask(change)))[0]).toBe(400);
  });

  it('names an unknown channel', async () => {
    expect(await refused(ask({ channelIds: ['nonsense'] }))).toEqual([
      422,
      'body.channelIds.0',
      'not_found',
    ]);
  });

  it('names an image that is unknown or not ready', async () => {
    const answer = [422, 'body.mediaIds.0', 'not_found'];
    expect(await refused(ask({ mediaIds: ['nonsense'] }))).toEqual(answer);
    expect(await refused(ask({ mediaIds: [processingMedia] }))).toEqual(answer);
  });

  it('refuses a prompt that is still too long without recent posts', async () => {
    const text = '\u0800'.repeat(10_000);
    const body = { text: `${text}`, writtenForChannelIds: [accountA], channelId: accountA };
    const quotes = { ...body, text: '\\'.repeat(10_000) };
    expect((await rewrite(server, quotes)).status).toBe(200);
    await forgetRuns();
    server.model.asked.length = 0;
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('social_accounts')
        .set({ display_name: 'x'.repeat(40_000) })
        .where('workspace_id', '=', workspaceId)
        .where('display_name', '=', 'Account A')
        .execute(),
    );
    try {
      expect(await refused(rewrite(server, body))).toEqual([422, 'body.text', 'too_long']);
      const long = brief([accountA], { brief: '\u0800'.repeat(4_000) });
      expect((await propose(server, long)).status).toBe(200);
    } finally {
      await owner.withActor(CLI, (trx) =>
        trx
          .updateTable('social_accounts')
          .set({ display_name: 'Account A' })
          .where(sql<boolean>`length(display_name) = 40000`)
          .execute(),
      );
    }
  });

  it('never mixes brands', async () => {
    const brand = await newBrand('Mixed');
    await assign(accountB, brand);
    try {
      expect(await refused(ask({ channelIds: [accountA, accountB] }))).toEqual([
        422,
        'body.channelIds',
        'brands_mixed',
      ]);
      const other = [422, 'body.writtenForChannelIds', 'other_brand'];
      const text = 'A text';
      const to = (from: string, channelId: string) =>
        refused(rewrite(server, { text, writtenForChannelIds: [from], channelId }));
      expect(await to(accountB, accountA)).toEqual(other);
      expect(await to(accountA, accountB)).toEqual(other);
    } finally {
      await assign(accountB, null);
    }
  });

  it('is refused while the assistant is off, or the opt-in is stale', async () => {
    const off = [422, 'workspace', 'assistant_off'];
    const settings = (change: object) =>
      owner.withActor(CLI, (trx) => trx.updateTable('assistant_settings').set(change).execute());
    await settings({ data_version: 999 });
    expect(await refused(ask())).toEqual(off);
    await settings({ data_version: 1, company: 'other' });
    expect(await refused(ask())).toEqual(off);
    await owner.withActor(CLI, (trx) => trx.deleteFrom('assistant_settings').execute());
    expect(await refused(ask())).toEqual(off);
  });

  it('is refused to a viewer, and to a restricted member for another channel or an image', async () => {
    const as = (who: TestMember, change: object) =>
      refused(propose(server, brief([accountA], change), { auth: who.auth }));
    expect((await as(viewer, {}))[0]).toBe(403);
    expect((await as(restricted, { channelIds: [accountB] }))[0]).toBe(403);
    expect((await as(restricted, { channelIds: [accountA, accountB] }))[0]).toBe(403);
    expect((await as(restricted, { mediaIds: ['any'] }))[0]).toBe(403);
    const body = { text: 'A text', writtenForChannelIds: [accountB], channelId: accountA };
    expect((await refused(rewrite(server, body, { auth: restricted.auth })))[0]).toBe(403);
  });

  it.each([
    ['an API key', {}],
    ['a signed-in agent', { signedIn: true }],
  ])('is refused to %s with every scope the assistant needs (AI-01)', async (_, kind) => {
    const token = randomGrantToken();
    await owner.withActor(CLI, (trx) =>
      insertTestGrant(trx, grantKey, token, {
        workspaceId,
        sponsorUserId: ownerId,
        scopes: ['ai:generate', 'channels:read', 'posts:read'],
        ...kind,
      }),
    );
    const auth = { bearer: token };
    expect((await refused(propose(server, brief([accountA]), { auth })))[0]).toBe(401);
    const body = { text: 'A text', writtenForChannelIds: [accountA], channelId: accountA };
    expect((await refused(rewrite(server, body, { auth })))[0]).toBe(401);
  });

  it('needs a key for the call', async () => {
    const { cookie } = ownerCookie as { cookie: string };
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/assistant/proposals`;
    const response = await server.app.request(url, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify(brief([accountA])),
    });
    await expectError(response, 428, 'idempotency_key_required');
    expect(await runs()).toEqual([]);
  });
});

describe('a resend', () => {
  const key = 'resend-key-1';
  const again = (change: object = {}) => propose(server, brief([accountA], change), { key });

  it('gets the same answer at no cost, also with the cap full', async () => {
    server = instance({ monthlyCapUsd: 1 });
    const first = await answerOf(await again());
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('rate_buckets')
        .set({ tokens: 1_000_000 })
        .where('key', '=', monthKey())
        .execute(),
    );
    expect(await answerOf(await again())).toEqual(first);
    expect(server.model.asked).toHaveLength(1);
    expect(await detailOf(await ask())).toEqual([422, 'workspace', 'cap_reached']);
  });

  it('gets a failed answer again too', async () => {
    server.model.reply = () => ({ reason: 'declined', cost: FAKE_COST, cause: 'stopped' });
    const first = await answerOf(await again());
    expect(await answerOf(await again())).toEqual(first);
    expect(server.model.asked).toHaveLength(1);
  });

  it('is refused for another request, a late one, and a member who lost the channel', async () => {
    const reused = 'idempotency_key_reused';
    const auth = (await member('resender', { onlyChannels: [accountA] })).auth;
    const mine = () => propose(server, brief([accountA]), { key, auth });
    await answerOf(await mine());
    const other = await propose(server, brief([accountA], { posts: 2 }), { key, auth });
    await expectError(other, 409, reused);
    await owner.withActor(CLI, (trx) => trx.deleteFrom('access_scopes').execute());
    await expectError(await mine(), 403, 'forbidden');
    await answerOf(await again());
    await ageRuns(16);
    await expectError(await again(), 409, reused);
    expect(server.model.asked).toHaveLength(2);
  });

  it('waits while the call runs, and starts over once it is lost', async () => {
    let meanwhile: Response | undefined;
    server.model.reply = async (asked, signal) => {
      meanwhile = await again();
      return await proposing()(asked, signal);
    };
    await answerOf(await again());
    await expectError(meanwhile as Response, 409, 'conflict');
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('assistant_runs')
        .set({ state: 'running', ended_at: null, answer: null, cost_micro_usd: null })
        .execute(),
    );
    await ageRuns(11);
    await expectError(await again(), 409, 'idempotency_key_reused');
  });
});

describe('a right lost during the call', () => {
  async function during(label: string, change: (who: TestMember) => Promise<unknown>) {
    const who = await member(label, { onlyChannels: [accountA] });
    server.model.reply = async (asked, signal) => {
      await change(who);
      return await proposing({ text: 'canary-answer' })(asked, signal);
    };
    const response = await propose(server, brief([accountA]), { auth: who.auth });
    expect(await response.clone().text()).not.toContain('canary-answer');
    expect(await runs()).toMatchObject([{ state: 'done' }]);
    expect(await spent()).toBe(FAKE_COST.microUsd);
    return response;
  }

  it('gives no answer to a member who was removed (AI-04)', async () => {
    const response = await during('removed', ({ id }) =>
      owner.withActor(CLI, async (trx) => {
        await trx.deleteFrom('access_scopes').where('user_id', '=', id).execute();
        await trx.deleteFrom('memberships').where('user_id', '=', id).execute();
      }),
    );
    await expectError(response, 404, 'not_found');
  });

  it('gives none to one who lost the channel, the role or the session', async () => {
    const channel = await during('lost-channel', ({ id }) =>
      owner.withActor(CLI, (trx) =>
        trx.deleteFrom('access_scopes').where('user_id', '=', id).execute(),
      ),
    );
    await expectError(channel, 403, 'forbidden');
    await forgetRuns();
    const role = await during('lost-role', ({ id }) =>
      owner.withActor(CLI, (trx) =>
        trx.updateTable('memberships').set({ role: 'viewer' }).where('user_id', '=', id).execute(),
      ),
    );
    await expectError(role, 403, 'forbidden');
    await forgetRuns();
    const session = await during('lost-session', ({ id }) =>
      owner.withActor(CLI, (trx) => trx.deleteFrom('sessions').where('user_id', '=', id).execute()),
    );
    await expectError(session, 401, 'unauthenticated');
  });

  it('gives none once the assistant was turned off', async () => {
    const response = await during('turned-off', () =>
      owner.withActor(CLI, (trx) => trx.deleteFrom('assistant_settings').execute()),
    );
    expect(await detailOf(response)).toEqual([422, 'workspace', 'assistant_off']);
  });
});
