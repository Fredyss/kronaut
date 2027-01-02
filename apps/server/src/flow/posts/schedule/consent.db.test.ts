import { buffer } from 'node:stream/consumers';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { moveTo, ok } from '../../../actors/destinations/testing.ts';
import {
  CONSENT,
  ConsentTestSettings,
  MISSING_FIELDS,
} from '../../../policy/approval-policy/consent/testing.ts';
import {
  addMember,
  decideCall,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import type { PostDto } from '../read/dto.ts';
import {
  type Auth,
  accountA,
  call,
  create,
  doc,
  draft,
  errorOf,
  fake,
  grantAuth,
  inMinutes,
  insertGrant,
  insertMedia,
  owner,
  ownerAuth,
  publishNow,
  requested,
  SYSTEM,
  scheduleCall,
  startPosts,
  stopPosts,
  store,
  TZ,
  workspaceId,
} from '../testing.ts';

let test: TestDatabase;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  fake.requireConsent(ConsentTestSettings);
  approver = await addMember('approver', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

const AT = { mode: 'instant', scheduleTz: TZ } as const;

function destId(post: PostDto): string {
  return post.destinations[0]?.id ?? '';
}

function missing(prefix: string) {
  return MISSING_FIELDS.map((field) => ({ path: `${prefix}.${field}`, code: 'setting_required' }));
}

function consentFor(post: PostDto, choices: object = CONSENT) {
  return { consent: { [destId(post)]: choices } };
}

async function readBack(post: PostDto): Promise<PostDto> {
  return (await (await call('GET', `posts/${post.id}`, ownerAuth)).json()) as PostDto;
}

function at(minutes = 120) {
  return { ...AT, scheduleLocal: inMinutes(minutes) };
}

function consentRows(post: PostDto) {
  const id = decodePublicId('destination', destId(post)) ?? '';
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('destination_consents')
      .select(['via', 'request_id', 'settings'])
      .where('destination_id', '=', id)
      .orderBy('created_at')
      .execute(),
  );
}

async function failPermanently(post: PostDto): Promise<{ readonly version: number }> {
  const id = decodePublicId('destination', destId(post)) ?? '';
  await moveTo(id, 'failed');
  await owner.withActor(SYSTEM, (trx) =>
    sql`insert into publish_attempts (workspace_id, destination_id, attempt_no, kind, worker_id, post_version,
          outcome, finished_at, error_code)
        values (${workspaceId}, ${id}, 1, 'publish', 'test', 1, 'permanent', now(),
          'privacy_level_option_mismatch')`.execute(trx),
  );
  return { version: (await readBack(post)).destinations[0]?.version ?? 0 };
}

async function originalOf(mediaId: string): Promise<{ key: string; bytes: Buffer }> {
  const id = decodePublicId('media', mediaId) ?? '';
  const { storage_key: key } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('media_assets')
      .select('storage_key')
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  const file = await store.open(key);
  if (file === null) throw new Error('the file was never there');
  return { key, bytes: await buffer(file.stream) };
}

async function bindingOf(post: PostDto): Promise<string | null> {
  const id = decodePublicId('destination', destId(post)) ?? '';
  const row = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select('approval_request_id')
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  return row.approval_request_id;
}

function destinationCall(post: PostDto, action: string, body: object, auth: Auth = ownerAuth) {
  return call('POST', `posts/${post.id}/destinations/${destId(post)}/${action}`, auth, body);
}

describe('scheduling a destination that needs consent', () => {
  it('refuses a schedule without consent and names each choice', async () => {
    const post = await create(ownerAuth, draft());
    const response = await scheduleCall(post, at());
    expect(response.status).toBe(422);
    expect(await errorOf(response)).toMatchObject({
      code: 'preflight_failed',
      details: missing('destinations.0.consent'),
    });
  });

  it("stores a person's consent and keeps it while the content stays the same", async () => {
    const post = await create(ownerAuth, draft());
    const scheduledPost = await ok(await scheduleCall(post, { ...at(), ...consentFor(post) }));
    expect(await consentRows(post)).toEqual([
      { via: 'schedule', request_id: null, settings: CONSENT },
    ]);
    const moved = await call('POST', `posts/${post.id}/reschedule`, ownerAuth, {
      expectedVersion: scheduledPost.version,
      ...at(180),
    });
    expect(moved.status).toBe(200);
  });

  it('refuses consent from an API key', async () => {
    const post = await create(ownerAuth, draft());
    const response = await scheduleCall(post, { ...at(), ...consentFor(post) }, grantAuth);
    expect(response.status).toBe(403);
    expect((await errorOf(response)).code).toBe('forbidden');
  });

  it('refuses consent for a destination the schedule does not take, and invalid choices', async () => {
    const post = await create(ownerAuth, draft());
    const stray = await scheduleCall(post, { ...at(), consent: { dest_unknown: CONSENT } });
    expect(await errorOf(stray)).toMatchObject({
      code: 'unprocessable',
      details: [{ path: 'body.consent.dest_unknown', code: 'destination_missing' }],
    });
    const wrong = await scheduleCall(post, { ...at(), ...consentFor(post, { privacyLevel: 'X' }) });
    expect(await errorOf(wrong)).toMatchObject({
      code: 'unprocessable',
      details: [
        { path: `body.consent.${destId(post)}.privacyLevel`, code: 'invalid_value' },
        { path: `body.consent.${destId(post)}.allowComment`, code: 'setting_required' },
      ],
    });
  });
});

describe('approving a destination that needs consent', () => {
  async function approved(): Promise<PostDto> {
    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
    const post = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(post);
    expect(request.destinations.map((d) => d.needsConsent)).toEqual([true]);
    const bare = await decideCall(request, 'approve', approver.auth);
    expect(bare.status).toBe(422);
    expect(await errorOf(bare)).toMatchObject({
      code: 'unprocessable',
      details: missing(`body.consent.${destId(post)}`),
    });
    const decided = await call('POST', `approval-requests/${request.id}/decisions`, approver.auth, {
      decision: 'approve',
      ...consentFor(post),
    });
    expect(decided.status).toBe(200);
    return await readBack(post);
  }

  it("records the approver's choices, and a key schedules under them", async () => {
    const post = await approved();
    expect(await consentRows(post)).toEqual([
      { via: 'approve', request_id: expect.any(String), settings: CONSENT },
    ]);
    expect((await scheduleCall(post, at(), grantAuth)).status).toBe(200);
  });

  it("refuses a person's consent for a destination its approval binds", async () => {
    const post = await approved();
    const response = await scheduleCall(post, { ...at(), ...consentFor(post) });
    expect(response.status).toBe(403);
  });

  it('refuses consent on a reject', async () => {
    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
    const post = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(post);
    const response = await call(
      'POST',
      `approval-requests/${request.id}/decisions`,
      approver.auth,
      {
        decision: 'reject',
        ...consentFor(post),
      },
    );
    expect(await errorOf(response)).toMatchObject({
      code: 'unprocessable',
      details: [{ path: 'body.consent', code: 'not_supported' }],
    });
  });
});

describe('after a permanent failure', () => {
  it('an unbound destination is sent again only with fresh consent', async () => {
    const post = await create(ownerAuth, draft());
    await ok(await scheduleCall(post, { ...at(), ...consentFor(post) }));
    const { version } = await failPermanently(post);
    const body = { expectedVersion: version, ...at() };
    const stale = await destinationCall(post, 'send-again', body);
    expect(await errorOf(stale)).toMatchObject({
      code: 'preflight_failed',
      details: missing('destinations.0.consent'),
    });
    expect(
      (await destinationCall(post, 'send-again', { ...body, ...consentFor(post) })).status,
    ).toBe(200);
  });

  it('a bound destination returns to draft, and its stale approval is not picked up again', async () => {
    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
    const post = await requested(await create(ownerAuth, draft()));
    await call(
      'POST',
      `approval-requests/${(await openRequestOf(post)).id}/decisions`,
      approver.auth,
      {
        decision: 'approve',
        ...consentFor(post),
      },
    );
    await ok(await scheduleCall(await readBack(post), at()));
    const { version } = await failPermanently(post);
    expect(await bindingOf(post)).not.toBeNull();
    const body = { expectedVersion: version, ...at() };
    const stale = await destinationCall(post, 'send-again', body);
    expect((await errorOf(stale)).code).toBe('preflight_failed');
    const given = await destinationCall(post, 'send-again', { ...body, ...consentFor(post) });
    expect(given.status).toBe(403);
    const draftPost = await ok(
      await destinationCall(post, 'return-to-draft', { expectedVersion: version }, grantAuth),
    );
    expect(draftPost.destinations[0]?.state).toBe('draft');
    expect(await bindingOf(post)).toBeNull();
    await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
    expect((await scheduleCall(draftPost, at())).status).toBe(422);
    expect((await scheduleCall(draftPost, { ...at(), ...consentFor(post) })).status).toBe(200);
  });
});

describe('after a post failed on its file', () => {
  it('is sent again under the consent it had, once the file is back', async () => {
    const mediaId = await insertMedia('ready');
    const post = await create(ownerAuth, {
      ...draft(),
      items: [{ doc: doc('S obrázkom'), media: [{ mediaId }] }],
    });
    await ok(await scheduleCall(post, { ...at(), ...consentFor(post) }));
    const { key, bytes } = await originalOf(mediaId);
    await store.delete(key);
    await putBytes(store, key, Buffer.from('other bytes'));
    await publishNow(decodePublicId('destination', destId(post)) ?? '');
    const [failed] = (await readBack(post)).destinations;
    expect(failed).toMatchObject({ state: 'failed', stateReason: 'media_damaged' });
    await store.delete(key);
    await putBytes(store, key, bytes);
    const body = { expectedVersion: failed?.version, ...at() };
    const sent = await ok(await destinationCall(post, 'send-again', body));
    expect(sent.destinations[0]?.state).toBe('scheduled');
  });
});

describe('standing approvals', () => {
  it('refuse a channel whose provider needs consent', async () => {
    await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
    const key = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('access_grants')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .orderBy('created_at', 'desc')
        .orderBy('id', 'desc')
        .executeTakeFirstOrThrow(),
    );
    const response = await call('POST', 'standing-approvals', ownerAuth, {
      grantId: encodePublicId('grant', key.id),
      channelIds: [accountA],
      windowEnd: Temporal.Now.instant().add({ hours: 24 }).toString(),
    });
    expect(response.status).toBe(422);
    expect((await errorOf(response)).details).toEqual([
      { path: 'body.channelIds.0', code: 'cannot_schedule' },
    ]);
  });
});
