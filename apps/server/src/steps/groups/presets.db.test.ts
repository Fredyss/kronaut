import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  accountA,
  call,
  doc,
  errorOf,
  grantAuth,
  insertAccount,
  insertGrant,
  owner,
  ownerAuth,
  SYSTEM,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { addMember } from '../approvals/testing.ts';
import { type GroupDto, internalGroup, join, leave, newGroup } from './testing.ts';

const GHOST = '0190a0a0-0000-7000-8000-000000000000';

let test: TestDatabase;
let pinterest: string;
let youtube: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  pinterest = await insertAccount('Preset pins', undefined, 'pinterest');
  youtube = await insertAccount('Preset videos', undefined, 'youtube');
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function savedText(name: string): Promise<string> {
  const response = await call('POST', 'saved-texts', ownerAuth, { name, doc: doc('Starter') });
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

function setText(group: GroupDto, savedTextId: string | null, auth = ownerAuth) {
  return call('PUT', `groups/${group.id}/saved-text`, auth, { savedTextId });
}

function setSettings(
  group: GroupDto,
  channelId: string,
  settings: Record<string, unknown>,
  auth = ownerAuth,
) {
  return call('PATCH', `groups/${group.id}/channels/${channelId}/settings`, auth, { settings });
}

async function read(group: GroupDto, auth = ownerAuth): Promise<GroupDto | undefined> {
  const response = await call('GET', 'groups', auth);
  expect(response.status).toBe(200);
  const { items } = (await response.json()) as { items: GroupDto[] };
  return items.find((item) => item.id === group.id);
}

async function presetAudits(group: GroupDto) {
  const rows = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'args_summary'])
      .where('resource_id', '=', internalGroup(group))
      .where('action', 'in', [
        'account_group.saved_text_updated',
        'account_group.channel_settings_updated',
      ])
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
  return rows.map((row) => [row.action, row.args_summary]);
}

async function blockedSessions(trx: TenantDb): Promise<number> {
  const { rows } = await sql<{ n: number }>`
    select count(distinct pid)::int as n from pg_locks where not granted
  `.execute(trx);
  return rows[0]?.n ?? 0;
}

describe('group starter text', () => {
  it('sets, keeps and clears the saved text, auditing each change once', async () => {
    const group = await newGroup('Starter');
    expect(group.savedTextId).toBeNull();
    const text = await savedText('Starter text');
    for (const value of [text, text, null]) {
      const response = await setText(group, value);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ id: group.id, savedTextId: value });
      expect((await read(group))?.savedTextId).toBe(value);
    }
    expect(await presetAudits(group)).toEqual([
      ['account_group.saved_text_updated', { saved_text_id: expect.any(String) }],
      ['account_group.saved_text_updated', { saved_text_id: null }],
    ]);
  });

  it('refuses an unknown saved text and an unknown group', async () => {
    const group = await newGroup('Unknown starter');
    for (const value of [encodePublicId('savedText', GHOST), 'nope']) {
      const response = await setText(group, value);
      expect(response.status).toBe(422);
      expect((await errorOf(response)).details).toEqual([
        { path: 'body.savedTextId', code: 'not_found' },
      ]);
    }
    const ghost = { ...group, id: encodePublicId('group', GHOST) };
    expect((await setText(ghost, null)).status).toBe(404);
  });

  it('keeps the group when its saved text is deleted', async () => {
    const group = await newGroup('Orphaned');
    await join(group, accountA);
    const text = await savedText('Short-lived');
    expect((await setText(group, text)).status).toBe(200);
    expect((await call('DELETE', `saved-texts/${text}`, ownerAuth)).status).toBe(204);
    expect(await read(group)).toMatchObject({ savedTextId: null, channelIds: [accountA] });
  });
});

describe('group channel settings', () => {
  it('changes only the settings sent, clears one with null, and audits each change once', async () => {
    const group = await newGroup('Settings');
    await join(group, pinterest, youtube);
    const steps = [
      [{ privacy: 'unlisted' }, { privacy: 'unlisted' }],
      [{ madeForKids: true }, { privacy: 'unlisted', madeForKids: true }],
      [{ madeForKids: true }, { privacy: 'unlisted', madeForKids: true }],
      [{ privacy: null }, { madeForKids: true }],
    ];
    for (const [sent, settings] of steps) {
      const response = await setSettings(group, youtube, sent ?? {});
      expect(response.status).toBe(200);
      expect(((await response.json()) as GroupDto).channelSettings).toEqual([
        { channelId: youtube, settings },
      ]);
    }
    expect((await setSettings(group, pinterest, { boardId: '42' })).status).toBe(200);
    expect((await read(group))?.channelSettings).toEqual([
      { channelId: pinterest, settings: { boardId: '42' } },
      { channelId: youtube, settings: { madeForKids: true } },
    ]);
    expect((await setSettings(group, pinterest, { boardId: null })).status).toBe(200);
    expect((await setSettings(group, youtube, { madeForKids: null })).status).toBe(200);
    expect((await read(group))?.channelSettings).toEqual([]);
    expect((await presetAudits(group)).map(([, args]) => args)).toEqual([
      { fields: ['privacy'] },
      { fields: ['madeForKids'] },
      { fields: ['privacy'] },
      { fields: ['boardId'] },
      { fields: ['boardId'] },
      { fields: ['madeForKids'] },
    ]);
  });

  it('refuses settings that belong to one post, unknown ones and wrong values', async () => {
    const group = await newGroup('Refused settings');
    await join(group, accountA, pinterest, youtube);
    const refusals = [
      [pinterest, { boardId: '42', title: 'One pin' }, 'title', 'unsupported'],
      [youtube, { title: 'One video' }, 'title', 'unsupported'],
      [accountA, { anything: true }, 'anything', 'unsupported'],
      [youtube, { privacy: 'secret' }, 'privacy', 'invalid_value'],
    ] as const;
    for (const [channelId, settings, field, code] of refusals) {
      const response = await setSettings(group, channelId, settings);
      expect(response.status).toBe(422);
      expect((await errorOf(response)).details).toEqual([{ path: `body.settings.${field}`, code }]);
    }
    expect((await read(group))?.channelSettings).toEqual([]);
  });

  it('gives 404 outside the group, and drops the settings with the membership', async () => {
    const group = await newGroup('Leaving');
    expect((await setSettings(group, youtube, { madeForKids: true })).status).toBe(404);
    await join(group, youtube);
    expect((await setSettings(group, youtube, { madeForKids: true })).status).toBe(200);
    await leave(group, youtube);
    await join(group, youtube);
    expect(await read(group)).toMatchObject({ channelIds: [youtube], channelSettings: [] });
  });
});

describe('group preset access', () => {
  it('shows a scoped grant only the settings of channels in its scope', async () => {
    const group = await newGroup('Scoped preset');
    await join(group, pinterest, youtube);
    await setSettings(group, pinterest, { boardId: '42' });
    await setSettings(group, youtube, { madeForKids: true });
    const scoped = await insertGrant({ scopes: ['groups:read'], accounts: [youtube] });
    expect(await read(group, scoped)).toMatchObject({
      channelIds: [youtube],
      channelSettings: [{ channelId: youtube, settings: { madeForKids: true } }],
    });
  });

  it('keeps two changes made at the same time', async () => {
    const group = await newGroup('Parallel preset');
    await join(group, youtube);
    const responses = await owner.withActor(SYSTEM, async (trx) => {
      await trx
        .selectFrom('account_group_members')
        .select('group_id')
        .where('group_id', '=', internalGroup(group))
        .forUpdate()
        .executeTakeFirstOrThrow();
      const started = [
        setSettings(group, youtube, { privacy: 'private' }),
        setSettings(group, youtube, { madeForKids: true }),
      ];
      await expect.poll(() => blockedSessions(trx), { timeout: 10_000 }).toBe(2);
      return started;
    });
    expect((await Promise.all(responses)).map((response) => response.status)).toEqual([200, 200]);
    expect((await read(group))?.channelSettings).toEqual([
      { channelId: youtube, settings: { privacy: 'private', madeForKids: true } },
    ]);
  });

  it('hides the starter text from a grant without posts:read', async () => {
    const group = await newGroup('Hidden starter');
    const text = await savedText('Hidden starter text');
    expect((await setText(group, text)).status).toBe(200);
    const blind = await insertGrant({ scopes: ['groups:read'] });
    const reader = await insertGrant({ scopes: ['groups:read', 'posts:read'] });
    expect((await read(group, blind))?.savedTextId).toBeNull();
    expect((await read(group, reader))?.savedTextId).toBe(text);
  });

  it('refuses preset writes from grants and from members without groups:write', async () => {
    const editor = await addMember('preset-editor', false);
    const group = await newGroup('Guarded preset');
    await join(group, youtube);
    for (const [auth, status] of [
      [grantAuth, 401],
      [editor.auth, 403],
    ] as const) {
      expect((await setText(group, null, auth)).status).toBe(status);
      expect((await setSettings(group, youtube, { madeForKids: true }, auth)).status).toBe(status);
    }
    expect((await read(group))?.channelSettings).toEqual([]);
  });
});
