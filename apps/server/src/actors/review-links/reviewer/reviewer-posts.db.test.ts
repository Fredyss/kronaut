import { randomBytes } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  accountA,
  accountB,
  CLI,
  call,
  create,
  db,
  doc,
  draft,
  fake,
  fetched,
  inMinutes,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  readyMedia,
  requested,
  savedText,
  scheduled,
  sign,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { ConsentTestSettings } from '../../../policy/approval-policy/consent/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { assign, newBrand } from '../../../steps/brands/testing.ts';
import type { ReviewPostDto } from './content.ts';
import { allowReviewers, asReviewer, makeLink, opened, verified } from './testing.ts';

let test: TestDatabase;
let maker: Member;
let counter = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  maker = await addMember('shower', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
  await allowReviewers(true);
});

afterEach(() => {
  fake.requireConsent(undefined);
});

function nextEmail(): string {
  counter += 1;
  return `viewer${counter}@outside.test`;
}

async function postsOf(cookie: string): Promise<ReviewPostDto[]> {
  const response = await asReviewer('GET', { cookie, path: 'posts' });
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: ReviewPostDto[] }).items;
}

function textOf(item: { doc: Record<string, unknown> } | undefined): string {
  return JSON.stringify(item?.doc ?? null);
}

async function attachVideo(postId: string, position: number, purgedAt: Date | null) {
  const storageKey = randomBytes(32).toString('hex');
  const post = internal(postId);
  await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const item = await trx
      .selectFrom('variant_items')
      .select(['workspace_id', 'id'])
      .where('post_id', '=', post)
      .where('role', '=', 'main')
      .orderBy('id')
      .executeTakeFirstOrThrow();
    const asset = await trx
      .insertInto('media_assets')
      .values({
        workspace_id: item.workspace_id,
        kind: 'video',
        state: 'ready',
        storage_key: storageKey,
        sha256: randomBytes(32),
        mime: 'video/mp4',
        bytes: '10',
        original_purged_at: purgedAt,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .insertInto('item_media')
      .values({
        workspace_id: item.workspace_id,
        item_id: item.id,
        media_asset_id: asset.id,
        position,
      })
      .execute();
  });
  return storageKey;
}

const varied = () => ({
  items: [
    { doc: doc('Default'), media: [{ mediaId: readyMedia, altText: 'Default alt' }] },
    { role: 'comment', doc: doc('First comment') },
  ],
  variants: [{ items: [{ doc: doc('Own text') }] }],
  destinations: [
    { accountId: accountA, publishType: 'post' },
    { accountId: accountB, publishType: 'post', variant: 0 },
  ],
});

describe('a reviewer reading the posts of a link', () => {
  it('shows each destination its own text, media and first comment, with media URLs that end in 10 minutes', async () => {
    const post = await create(ownerAuth, varied());
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(link.token));

    expect(shown?.id).toBe(post.id);
    expect(shown?.approval).toBeNull();
    const [first, second] = shown?.destinations ?? [];
    expect(first?.channelName).toBe('Account A');
    expect(first?.network).toBe(post.destinations[0]?.provider);
    expect(first?.items.map((item) => item.role)).toEqual(['main', 'comment']);
    expect(textOf(first?.items[0])).toContain('Default');
    expect(textOf(first?.items[1])).toContain('First comment');
    expect(second?.channelName).toBe('Account B');
    expect(second?.items).toHaveLength(1);
    expect(textOf(second?.items[0])).toContain('Own text');

    const media = first?.items[0]?.media[0];
    expect(media).toMatchObject({ kind: 'image', altText: 'Default alt' });
    const exp = Number(new URL(media?.previewUrl ?? 'http://x').searchParams.get('exp'));
    const left = exp - Date.now() / 1000;
    expect(left).toBeGreaterThan(500);
    expect(left).toBeLessThanOrEqual(600);
  });

  it('gives a video a playable URL while its original is kept, and none once it is purged', async () => {
    const post = await create(ownerAuth, draft());
    const kept = await attachVideo(post.id, 0, null);
    await attachVideo(post.id, 1, new Date());
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(link.token));

    const [playable, purged] = shown?.destinations[0]?.items[0]?.media ?? [];
    expect(playable).toMatchObject({ kind: 'video', previewUrl: null, original: 'stored' });
    expect(playable?.playUrl).toContain(kept);
    expect(playable?.id).toMatch(/^media_/);
    expect(playable?.id).not.toBe(purged?.id);
    const exp = Number(new URL(playable?.playUrl ?? 'http://x').searchParams.get('exp'));
    expect(exp - Date.now() / 1000).toBeLessThanOrEqual(600);
    expect(purged).toMatchObject({ kind: 'video', playUrl: null, original: 'cleared' });
  });

  it('gives the link to the network only at a channel whose video is gone', async () => {
    const post = await create(ownerAuth, varied());
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ remote_url: 'https://social.example.test/@a/1' })
        .where('post_id', '=', internal(post.id))
        .execute(),
    );
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const cookie = await opened(link.token);
    const links = async () =>
      (await postsOf(cookie))[0]?.destinations.map(({ remoteUrl }) => remoteUrl);
    expect(await links()).toEqual([null, null]);
    await attachVideo(post.id, 1, null);
    expect(await links()).toEqual([null, null]);
    await attachVideo(post.id, 2, new Date());
    expect(await links()).toEqual(['https://social.example.test/@a/1', null]);
  });

  it('leaves out deleted posts and never shows a post outside the set', async () => {
    const kept = await create(ownerAuth, draft());
    const gone = await create(ownerAuth, draft());
    await create(ownerAuth, draft());
    const link = await makeLink(maker.auth, [kept.id, gone.id], { inviteeEmail: nextEmail() });
    expect((await call('DELETE', `posts/${gone.id}`, ownerAuth)).status).toBe(204);

    const shown = await postsOf(await opened(link.token));
    expect(shown.map((post) => post.id)).toEqual([kept.id]);
  });
});

describe('the open approval request a reviewer sees', () => {
  it('says when the link creator already voted, so an approval here adds no vote (REV-08)', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const request = await openRequestOf(post);
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const cookie = await opened(link.token);

    const [before] = await postsOf(cookie);
    expect(before?.approval).toMatchObject({
      requestId: request.id,
      destinationIds: post.destinations.map((d) => d.id),
      needsConsent: false,
      creatorVoted: false,
      yourDecision: null,
    });

    await decided(request, 'approve', maker.auth);
    const [after] = await postsOf(cookie);
    expect(after?.approval?.creatorVoted).toBe(true);
  });

  it('counts a vote through another of the creator’s links, and shows the reviewer their own decision', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const firstEmail = nextEmail();
    const first = await makeLink(maker.auth, [post.id], { inviteeEmail: firstEmail });
    const second = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const firstCookie = await verified(first, firstEmail);
    const request = await openRequestOf(post);
    const path = `approval-requests/${request.id}/decisions`;
    const body = { decision: 'approve' };
    expect((await asReviewer('POST', { cookie: firstCookie, path, body })).status).toBe(200);

    const [own] = await postsOf(firstCookie);
    expect(own?.approval).toMatchObject({ creatorVoted: false, yourDecision: 'approve' });
    const [theirs] = await postsOf(await opened(second.token));
    expect(theirs?.approval).toMatchObject({ creatorVoted: true, yourDecision: null });
  });

  it('ignores a vote through a revoked link of the creator, which no longer counts (REV-08)', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const firstEmail = nextEmail();
    const first = await makeLink(maker.auth, [post.id], { inviteeEmail: firstEmail });
    const request = await openRequestOf(post);
    const path = `approval-requests/${request.id}/decisions`;
    const cookie = await verified(first, firstEmail);
    expect((await asReviewer('POST', { cookie, path, body: { decision: 'approve' } })).status).toBe(
      200,
    );
    expect((await call('POST', `review-links/${first.id}/revoke`, maker.auth)).status).toBe(204);

    const second = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(second.token));
    expect(shown?.approval?.creatorVoted).toBe(false);
  });

  it('ignores a vote through a link whose invitee has since become a member of the workspace', async () => {
    const post = await requested(await create(ownerAuth, draft()));
    const firstEmail = nextEmail();
    const first = await makeLink(maker.auth, [post.id], { inviteeEmail: firstEmail });
    const request = await openRequestOf(post);
    const path = `approval-requests/${request.id}/decisions`;
    const cookie = await verified(first, firstEmail);
    expect((await asReviewer('POST', { cookie, path, body: { decision: 'approve' } })).status).toBe(
      200,
    );
    const second = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [counted] = await postsOf(await opened(second.token));
    expect(counted?.approval?.creatorVoted).toBe(true);

    const joined = await addMember('joiner', false);
    const moved = await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('users')
        .set({ email: firstEmail, email_normalized: firstEmail })
        .where('id', '=', joined.id)
        .executeTakeFirst(),
    );
    expect(moved.numUpdatedRows).toBe(1n);

    const [shown] = await postsOf(await opened(second.token));
    expect(shown?.approval?.creatorVoted).toBe(false);
  });

  it('says whether the policy lets a reviewer decide, now and when the request was opened', async () => {
    await allowReviewers(false);
    const early = await requested(await create(ownerAuth, draft()));
    await allowReviewers(true);
    const late = await requested(await create(ownerAuth, draft()));
    const link = await makeLink(maker.auth, [early.id, late.id], { inviteeEmail: nextEmail() });
    const cookie = await opened(link.token);
    const allows = async () => {
      const shown = await postsOf(cookie);
      return [early, late].map(
        (post) => shown.find((item) => item.id === post.id)?.approval?.policyAllows,
      );
    };
    expect(await allows()).toEqual([false, true]);
    await allowReviewers(false);
    expect(await allows()).toEqual([false, false]);
  });

  it('follows each post’s own brand when it says whether the policy lets a reviewer decide', async () => {
    await allowReviewers(false);
    const brand = await newBrand('Clients decide');
    await assign(accountB, brand);
    try {
      const rules = {
        mode: 'required',
        requiredApprovals: 1,
        allowSelfApproval: false,
        rescheduleToleranceMin: 0,
      };
      const path = `approval-policy/brands/${brand.id}`;
      const body = { ...rules, allowReviewerLinks: true };
      expect((await call('PUT', path, ownerAuth, body)).status).toBe(200);
      const closed = await requested(await create(ownerAuth, draft()));
      const open = await requested(await create(ownerAuth, draft(accountB)));
      const link = await makeLink(maker.auth, [open.id, closed.id], { inviteeEmail: nextEmail() });
      const shown = await postsOf(await opened(link.token));
      const allowed = new Map(shown.map((post) => [post.id, post.approval?.policyAllows]));
      expect(allowed.get(open.id)).toBe(true);
      expect(allowed.get(closed.id)).toBe(false);
    } finally {
      await assign(accountB, null);
    }
  });

  it('shows the time the open request binds, not one left from an earlier request', async () => {
    await setPolicy({ reschedule_tolerance_min: 15 });
    const schedule = { scheduleLocal: inMinutes(120), scheduleTz: TZ };
    const post = await requested(await create(ownerAuth, draft()), { schedule });
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const cookie = await opened(link.token);
    const [bound] = await postsOf(cookie);
    expect(bound?.scheduleLocal?.slice(0, 16)).toBe(schedule.scheduleLocal.slice(0, 16));
    expect(bound).toMatchObject({ scheduleTz: TZ, approval: { toleranceMin: 15 } });

    const first = await openRequestOf(post);
    const withdrawn = await call('POST', `approval-requests/${first.id}/withdraw`, ownerAuth);
    expect(withdrawn.status).toBe(200);
    await requested(await fetched(post));
    const [unbound] = await postsOf(cookie);
    expect(unbound).toMatchObject({
      scheduleLocal: null,
      scheduleTz: null,
      approval: { toleranceMin: null },
    });
  });

  it('shows the channel signature the approval binds, also after the channel drops it', async () => {
    await sign((await savedText('Signed by the shop')).id);
    try {
      const post = await requested(await create(ownerAuth, draft()));
      await sign(null);
      const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
      const [shown] = await postsOf(await opened(link.token));
      expect(textOf(shown?.destinations[0]?.items[0])).toContain('Signed by the shop');
    } finally {
      await sign(null);
    }
  });

  it('says so too when a key the link creator sponsors asked for the approval', async () => {
    const key = await insertGrant({
      scopes: ['posts:read', 'posts:draft', 'posts:submit'],
      sponsorUserId: maker.id,
    });
    const post = await requested(await create(key, draft()), {}, key);
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(link.token));
    expect(shown?.approval?.creatorRequested).toBe(true);
  });

  it('shows a scheduled post with the signature it was frozen with', async () => {
    await setPolicy({ mode: 'none' });
    await sign((await savedText('Frozen when scheduled')).id);
    try {
      const post = await scheduled(await create(ownerAuth, draft()));
      await sign(null);
      const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
      const [shown] = await postsOf(await opened(link.token));
      expect(shown?.approval).toBeNull();
      expect(textOf(shown?.destinations[0]?.items[0])).toContain('Frozen when scheduled');
    } finally {
      await sign(null);
    }
  });

  it('shows no alt text the post itself does not carry', async () => {
    const media = [{ mediaId: readyMedia }];
    await owner.withActor(CLI, (trx) =>
      trx
        .updateTable('media_assets')
        .set({ alt_text: 'Library alt' })
        .where('id', '=', decodePublicId('media', readyMedia) ?? '')
        .executeTakeFirstOrThrow(),
    );
    const body = { ...draft(), items: [{ doc: doc('With a picture'), media }] };
    const post = await create(ownerAuth, body);
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(link.token));
    expect(shown?.destinations[0]?.items[0]?.media[0]?.altText).toBeNull();
  });

  it('says when the link creator asked for the approval, so an approval here never counts (REV-04)', async () => {
    const own = await requested(await create(maker.auth, draft()), {}, maker.auth);
    const other = await requested(await create(ownerAuth, draft()));
    const link = await makeLink(maker.auth, [own.id, other.id], { inviteeEmail: nextEmail() });
    const cookie = await opened(link.token);
    const flags = async () => {
      const shown = await postsOf(cookie);
      return [own, other].map(
        (post) => shown.find((item) => item.id === post.id)?.approval?.creatorRequested,
      );
    };
    expect(await flags()).toEqual([true, false]);
    await setPolicy({ allow_self_approval: true });
    expect(await flags()).toEqual([true, false]);
    const later = await requested(await create(maker.auth, draft()), {}, maker.auth);
    const again = await makeLink(maker.auth, [later.id], { inviteeEmail: nextEmail() });
    const [allowed] = await postsOf(await opened(again.token));
    expect(allowed?.approval?.creatorRequested).toBe(false);
  });

  it('says when a destination needs a person’s consent, which a reviewer cannot give (REV-07)', async () => {
    fake.requireConsent(ConsentTestSettings);
    const post = await requested(await create(ownerAuth, draft()));
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: nextEmail() });
    const [shown] = await postsOf(await opened(link.token));
    expect(shown?.approval?.needsConsent).toBe(true);
  });
});
