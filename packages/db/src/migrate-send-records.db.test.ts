import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { createDatabaseIn, query, recordThrough } from './testing/migrate.ts';
import { POSTGRES_IMAGE } from './testing.ts';

const W = '01900000-0000-7000-8000-000000000ab1';
const ACCOUNT = '01900000-0000-7000-8000-000000000900';
// A channel has one running send at a time.
const SECOND_ACCOUNT = '01900000-0000-7000-8000-000000000903';
const ACCOUNT_OF: Readonly<Record<string, string>> = {
  youtube: '01900000-0000-7000-8000-000000000904',
  instagram: '01900000-0000-7000-8000-000000000905',
  linkedin: '01900000-0000-7000-8000-000000000906',
};
const VARIANT = '01900000-0000-7000-8000-000000000901';
const ASSET = '01900000-0000-7000-8000-000000000902';
const id = (n: number) => `01900000-0000-7000-8000-000000000${n}`;
const attemptId = (n: number, no: number) => `01900000-0000-7000-8000-${n}00000000${no}`;

interface Item {
  readonly state: string;
  readonly remoteId?: string;
}

interface Attempt {
  readonly outcome: string | null;
  readonly kind?: 'publish' | 'verify';
  readonly sent?: boolean;
  readonly position?: number | null;
  readonly version?: number;
}

interface Seed {
  readonly n: number;
  readonly state: string;
  readonly reason?: string;
  readonly remoteId?: string;
  readonly account?: string;
  readonly provider?: string;
  readonly items?: readonly Item[];
  readonly attempts?: readonly Attempt[];
}

const text = (value: string | null | undefined) =>
  value === null || value === undefined ? 'null' : `'${value}'`;

function snapshot(version: number, account: string): string {
  const media = {
    assetId: ASSET,
    sha256: 'ab'.repeat(32),
    kind: 'image',
    mime: 'image/png',
    bytes: 7,
    altText: null,
    aiGenerated: false,
    transform: null,
  };
  return JSON.stringify({
    variants: [
      {
        id: VARIANT,
        items: [
          { position: 0, media: [media] },
          { position: 1, media: [] },
        ],
      },
    ],
    destinations: [
      {
        socialAccountId: account,
        publishType: 'post',
        variantId: VARIANT,
        settings: { revision: version },
      },
    ],
  });
}

function revision(n: number, version: number, account: string): string {
  const hash = `decode(repeat('0${version}', 32), 'hex')`;
  return `insert into post_revisions (workspace_id, post_id, post_version, snapshot, snapshot_v, content_hash,
        content_hash_v, reason)
      values ('${W}', '${id(n)}', ${version}, '${snapshot(version, account)}', 1, ${hash}, 1, 'schedule');
    insert into revision_destinations (workspace_id, post_id, post_version, social_account_id, publish_type,
        variant_id, content_hash)
      values ('${W}', '${id(n)}', ${version}, '${account}', 'post', '${VARIANT}', ${hash});`;
}

function item(n: number, { state, remoteId }: Item, position: number): string {
  return `insert into destination_items (workspace_id, destination_id, position, role, state, rendered_text,
        rendered_sha256, send_started_at, remote_id)
      values ('${W}', '${id(n + 100)}', ${position}, '${position === 0 ? 'main' : 'thread'}', '${state}',
        'Part ${position}', decode(repeat('ee', 32), 'hex'), now(), ${text(remoteId)});`;
}

function attempt(n: number, a: Attempt, index: number): string {
  const position = a.position === undefined ? 0 : a.position;
  return `insert into publish_attempts (workspace_id, id, destination_id, attempt_no, kind, worker_id, post_version,
        public_send_at, finished_at, outcome, item_position, error_code)
      values ('${W}', '${attemptId(n, index + 1)}', '${id(n + 100)}', ${index + 1}, '${a.kind ?? 'publish'}', 'w',
        ${a.version ?? 2}, ${a.sent === false ? 'null' : 'now()'}, ${a.outcome === null ? 'null' : 'now()'},
        ${text(a.outcome)}, ${position ?? 'null'}, ${a.outcome === 'ok' ? 'null' : `'E'`});`;
}

function seeded(seed: Seed): string {
  const { n, state, reason, remoteId, account = ACCOUNT, items = [], attempts = [] } = seed;
  const { provider = 'mastodon' } = seed;
  return `insert into posts (workspace_id, id, origin) values ('${W}', '${id(n)}', 'ui');
    ${revision(n, 1, account)} ${revision(n, 2, account)}
    insert into post_destinations (workspace_id, id, post_id, social_account_id, provider, account_label,
        publish_type, selection_source, state, state_reason, frozen_post_version, frozen_at, remote_id, provider_state)
      values ('${W}', '${id(n + 100)}', '${id(n)}', '${account}', '${provider}', 'X', 'post', 'manual', '${state}',
        ${text(reason)}, 2, now(), ${text(remoteId)}, '{"upload":"u"}');
    ${items.map((entry, position) => item(n, entry, position)).join('\n')}
    ${attempts.map((entry, index) => attempt(n, entry, index)).join('\n')}`;
}

// The version before this one leaves the item `sending` while a refused or absent send waits for its next try.
const SEEDS: readonly Seed[] = [
  {
    n: 101,
    state: 'published',
    remoteId: 'r1',
    items: [{ state: 'confirmed', remoteId: 'r1' }],
    attempts: [{ outcome: 'ok' }],
  },
  { n: 102, state: 'published', remoteId: 'r2' },
  {
    n: 103,
    state: 'publishing',
    items: [{ state: 'confirmed', remoteId: 'r3' }, { state: 'sending' }, { state: 'pending' }],
    attempts: [{ outcome: 'ok' }, { outcome: null, position: 1 }],
  },
  {
    n: 104,
    state: 'unconfirmed',
    reason: 'verify_inconclusive',
    items: [{ state: 'pending' }],
    attempts: [
      { outcome: 'unconfirmed', position: null },
      { kind: 'verify', outcome: 'permanent' },
    ],
  },
  { n: 105, state: 'verifying', reason: 'timeout' },
  {
    n: 106,
    state: 'retry_wait',
    reason: 'rate_limited',
    items: [{ state: 'sending' }],
    attempts: [
      { outcome: 'unconfirmed' },
      { kind: 'verify', outcome: 'verify_absent', sent: false },
      { outcome: 'rate_limited' },
    ],
  },
  {
    n: 107,
    state: 'retry_wait',
    reason: 'absent_verified',
    items: [{ state: 'sending' }],
    attempts: [
      { outcome: 'retry_not_sent', sent: false },
      { outcome: 'unconfirmed' },
      { kind: 'verify', outcome: 'verify_absent', sent: false },
    ],
  },
  {
    n: 108,
    state: 'failed',
    reason: 'rejected',
    items: [{ state: 'failed' }],
    attempts: [{ outcome: 'retry_not_sent' }, { outcome: 'permanent' }],
  },
  {
    n: 109,
    state: 'retry_wait',
    items: [{ state: 'sending' }],
    attempts: [{ outcome: 'interrupted' }],
  },
  {
    n: 110,
    state: 'scheduled',
    items: [{ state: 'pending' }, { state: 'skipped' }],
    attempts: [{ outcome: 'retry_not_sent', sent: false }],
  },
  { n: 111, state: 'scheduled' },
  { n: 112, state: 'draft', attempts: [{ outcome: 'unconfirmed', version: 1 }] },
  {
    n: 113,
    state: 'unconfirmed',
    reason: 'verify_inconclusive',
    items: [{ state: 'unconfirmed' }],
    attempts: [{ outcome: 'unconfirmed', version: 1 }],
  },
  {
    n: 114,
    state: 'published',
    items: [{ state: 'pending' }],
    attempts: [{ outcome: 'unconfirmed' }],
  },
  {
    n: 115,
    state: 'draft',
    items: [{ state: 'pending' }],
    attempts: [{ outcome: 'unconfirmed', position: 3 }],
  },
  {
    n: 116,
    state: 'verifying',
    reason: 'timeout',
    items: [{ state: 'unconfirmed' }],
    attempts: [{ outcome: 'unconfirmed' }, { outcome: 'interrupted' }],
  },
  {
    n: 117,
    state: 'retry_wait',
    reason: 'rate_limited',
    items: [{ state: 'confirmed', remoteId: 'r17' }, { state: 'sending' }, { state: 'pending' }],
    attempts: [
      { outcome: 'ok' },
      { outcome: 'retry_not_sent', sent: false, position: 1 },
      { outcome: 'rate_limited', position: 1 },
    ],
  },
  {
    n: 118,
    state: 'retry_wait',
    reason: 'transient_error',
    items: [{ state: 'sending' }],
    attempts: [{ outcome: 'retry_not_sent' }, { outcome: 'retry_not_sent' }],
  },
  {
    n: 119,
    state: 'blocked',
    reason: 'account_disconnected',
    items: [{ state: 'sending' }],
    attempts: [{ outcome: 'retry_not_sent' }],
  },
  {
    n: 120,
    state: 'publishing',
    account: SECOND_ACCOUNT,
    items: [{ state: 'pending' }],
    attempts: [
      { outcome: 'retry_not_sent', sent: false },
      { outcome: null, sent: false },
    ],
  },
  {
    n: 126,
    provider: 'instagram',
    account: ACCOUNT_OF['instagram'] as string,
    state: 'scheduled',
    items: [{ state: 'pending' }],
    attempts: [{ outcome: 'retry_not_sent', version: 1 }],
  },
  ...(
    [
      [121, 'youtube', 'retry_wait', ['rate_limited']],
      [122, 'instagram', 'failed', ['retry_not_sent', 'permanent']],
      [123, 'linkedin', 'retry_wait', ['retry_not_sent', 'rate_limited']],
      [124, 'youtube', 'failed', ['permanent']],
      [125, 'instagram', 'retry_wait', ['rate_limited']],
    ] as const
  ).map(([n, provider, state, outcomes]) => ({
    n,
    provider,
    account: ACCOUNT_OF[provider] as string,
    state,
    reason: 'x',
    items: [{ state: state === 'failed' ? 'failed' : 'sending' }],
    attempts: outcomes.map((outcome) => ({ outcome })),
  })),
];

interface Row {
  readonly n: number;
  readonly position: number;
  readonly state: string;
  readonly basis: string | null;
  readonly resent: boolean;
  readonly has_send: boolean;
  readonly opened: boolean;
  readonly remote_id: string | null;
  readonly refusal: unknown;
  readonly rendered_text: string | null;
  readonly provider_state: unknown;
  readonly settings: unknown;
  readonly media: unknown;
  readonly hash: string | null;
  readonly as_frozen: boolean;
  readonly attempt_id: string | null;
}

let container: StartedPostgreSqlContainer;
let url: string;
let rows: Row[];

beforeAll(async () => {
  container = await new PostgreSqlContainer(POSTGRES_IMAGE).start();
  url = await createDatabaseIn(container, 'send_records');
  await recordThrough(url, 85);
  await query(
    url,
    `begin; set local session_replication_role = replica;
     do $$ declare c record; begin
       for c in select conname from pg_constraint
                 where conrelid = 'post_destinations'::regclass and (contype = 'c' or conname like 'fk_dest%') loop
         execute format('alter table post_destinations drop constraint %I', c.conname);
       end loop;
     end $$;
     insert into workspaces (id, organization_id, slug, name, timezone, default_language)
       values ('${W}', '${id(990)}', 'w', 'W', 'UTC', 'en');
     insert into social_accounts (workspace_id, id, provider, provider_app_id, provider_account_id, account_kind,
         handle, display_name)
       values ('${W}', '${ACCOUNT}', 'mastodon', '${id(991)}', 'a', 'user', 'x', 'X'),
              ('${W}', '${SECOND_ACCOUNT}', 'mastodon', '${id(991)}', 'b', 'user', 'y', 'Y')
         ${Object.entries(ACCOUNT_OF)
           .map(
             ([provider, account]) =>
               `, ('${W}', '${account}', '${provider}', '${id(991)}', 'c', 'user', 'z', 'Z')`,
           )
           .join('')};
     ${SEEDS.map(seeded).join('\n')} commit;`,
  );
  await migrate({ connectionString: url });
  rows = await query<Row>(
    url,
    `select right(destination_id::text, 3)::int - 100 as n, position, state, basis, resent, send_id is not null as has_send,
            opened_at is not null as opened,
            remote_id, refusal, rendered_text, provider_state, settings, media, encode(content_hash, 'hex') as hash,
            attempt_id, frozen_at is not distinct from (
              select d.frozen_at from post_destinations d where d.id = destination_id) as as_frozen
       from destination_sends order by 1, 2`,
  );
}, 120_000);

afterAll(async () => {
  await container.stop();
});

const verdicts = (n: number) =>
  rows
    .filter((row) => row.n === n)
    .map((row) => [row.position, row.state, row.basis, row.resent] as const);
const only = (n: number, position = 0) => {
  const row = rows.find((r) => r.n === n && r.position === position);
  if (row === undefined) throw new Error(`no record for ${n}`);
  return row;
};

describe('a part gets the record its history allows', () => {
  it.each([
    ['confirmed with its id', 101, [[0, 'confirmed', null, false]]],
    ['a published main post without items', 102, [[0, 'confirmed', null, false]]],
    [
      'a chain in the middle of its second part',
      103,
      [
        [0, 'confirmed', null, false],
        [1, 'open', null, false],
        [2, 'ready', 'new', false],
      ],
    ],
    ['the current part of an unconfirmed destination', 104, [[0, 'open', null, false]]],
    ['a destination being checked that has no item', 105, [[0, 'open', null, false]]],
    ['a refusal after a send nobody settled', 106, [[0, 'open', null, true]]],
    ['a send that a check found absent', 107, [[0, 'ready', 'absent', false]]],
    ['a send whose attempts were all refused', 108, [[0, 'ready', 'refused', false]]],
    ['a send that was cut off', 109, [[0, 'open', null, false]]],
    ['an attempt that never sent, and a skipped part', 110, [[0, 'ready', 'new', false]]],
    ['a post that was never tried', 111, []],
    ['a draft whose earlier send is unsettled', 112, [[0, 'open', null, false]]],
    ['a post published by hand', 114, [[0, 'open', null, false]]],
    [
      'an attempt for a part an edit took away',
      115,
      [
        [0, 'ready', 'new', false],
        [3, 'open', null, false],
      ],
    ],
    ['two sends that may both be live', 116, [[0, 'open', null, true]]],
    [
      'a chain whose second part waits after a refusal',
      117,
      [
        [0, 'confirmed', null, false],
        [1, 'ready', 'refused', false],
        [2, 'ready', 'new', false],
      ],
    ],
    ['a send that waits after two temporary refusals', 118, [[0, 'ready', 'refused', false]]],
    ['a send the old version left in flight when it was blocked', 119, [[0, 'open', null, false]]],
    ['a run that was stopped before its send', 120, [[0, 'ready', 'new', false]]],
    ['a refusal of YouTube for good', 124, [[0, 'ready', 'refused', false]]],
    ['a rate limit of Instagram', 125, [[0, 'ready', 'refused', false]]],
  ])('%s', (_title, n, expected) => {
    expect(verdicts(n)).toEqual(expected);
  });
});

// The app asks a person before such a part is scheduled anew, and the retry of the same schedule goes on.
it.each([
  ['the upload limit of YouTube', 121, { kind: 'rate_limited', code: 'E', unproven: true }],
  ['a temporary error of Instagram', 122, { kind: 'permanent', code: 'E', unproven: true }],
  ['a video LinkedIn still waits for', 123, { kind: 'rate_limited', code: 'E', unproven: true }],
])('keeps in doubt what was refused with %s', (_, n, refusal) => {
  expect(only(n)).toMatchObject({
    state: 'open',
    basis: null,
    resent: false,
    refusal,
    provider_state: { upload: 'u' },
    hash: '02'.repeat(32),
    as_frozen: true,
  });
});

// Its schedule isn't the one that was sent, so the next claim checks it instead of sending it.
it('keeps in doubt what was refused before the post was scheduled anew', () => {
  expect(only(126)).toMatchObject({
    state: 'open',
    refusal: { unproven: true },
    hash: '01'.repeat(32),
    settings: { revision: 1 },
    as_frozen: false,
  });
});

it('gives every open and confirmed part a send that a person can confirm', () => {
  expect(rows.filter((row) => row.has_send !== (row.state !== 'ready'))).toEqual([]);
});

it('keeps the id of a live part and the reason of a refusal', () => {
  expect(only(101).remote_id).toBe('r1');
  expect(only(108).refusal).toEqual({ kind: 'permanent', code: 'E' });
});

it('hands the working state only to the part that is still being sent', () => {
  expect(only(103, 1).provider_state).toEqual({ upload: 'u' });
  const others = [only(103, 0), only(103, 2), only(110), only(117, 0), only(117, 2)];
  expect(others.map((row) => row.provider_state)).toEqual(others.map(() => ({})));
});

// The retry asks the network about the earlier upload, and only a record that is as frozen keeps its state.
it.each([
  ['refused', 117, 1],
  ['refused', 118, 0],
  ['absent', 107, 0],
])('lets the retry of a part that was %s go on with the earlier upload', (basis, n, position) => {
  expect(only(n, position)).toMatchObject({
    state: 'ready',
    basis,
    provider_state: { upload: 'u' },
    rendered_text: `Part ${position}`,
    hash: '02'.repeat(32),
    as_frozen: true,
  });
});

// The cleanup after a deleted post keeps a record for 180 days from there, and drops one that never started at once.
it('knows when a refused or absent part was sent, and that a new one never was', () => {
  const opened = (basis: string | null) =>
    new Set(rows.filter((row) => row.basis === basis).map((row) => row.opened));
  for (const basis of ['refused', 'absent', null]) expect(opened(basis)).toEqual(new Set([true]));
  expect(opened('new')).toEqual(new Set([false]));
});

it('describes an open part by the revision that was sent, without the text of a later one', () => {
  expect(only(104)).toMatchObject({
    settings: { revision: 2 },
    hash: '02'.repeat(32),
    rendered_text: 'Part 0',
    attempt_id: attemptId(104, 1),
    media: [
      {
        id: ASSET,
        sha256: 'ab'.repeat(32),
        mime: 'image/png',
        bytes: 7,
        aiGenerated: false,
      },
    ],
  });
  expect(only(113)).toMatchObject({
    settings: { revision: 1 },
    hash: '01'.repeat(32),
    rendered_text: null,
  });
});

it('no longer lets the app say that a send started', async () => {
  await expect(
    query(
      url,
      `set app.workspace_id = '${W}'; set role kronaut_app;
       update publish_attempts set public_send_at = now()`,
    ),
  ).rejects.toThrow(/permission denied/);
});
