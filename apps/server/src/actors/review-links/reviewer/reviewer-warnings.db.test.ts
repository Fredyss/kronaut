import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  accountA,
  CLI,
  create,
  doc,
  internal,
  owner,
  ownerAuth,
  requested,
  startPosts,
  stopPosts,
} from '../../../flow/posts/testing.ts';
import { SCAN_LIMIT } from '../../../records/frozen-content/scan-limit.ts';
import { addMember, type Member, setPolicy } from '../../../steps/approvals/testing.ts';
import type { ReviewPostDto } from './content.ts';
import { allowReviewers, asReviewer, makeLink, opened } from './testing.ts';

let test: TestDatabase;
let maker: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  maker = await addMember('warner', true);
  await setPolicy({ mode: 'required', allow_self_approval: false });
  await allowReviewers(true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function lengthen(post: PostDto): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await sql`alter table post_revisions disable trigger trg_revision_immutable`.execute(trx);
    const longer = await sql`
      update post_revisions
      set snapshot = replace(snapshot::text, 'PADDING', repeat('a', ${SCAN_LIMIT + 1}::int))::jsonb
      where post_id = ${internal(post.id)}
    `.execute(trx);
    expect(Number(longer.numAffectedRows)).toBe(1);
    await sql`alter table post_revisions enable trigger trg_revision_immutable`.execute(trx);
  });
}

async function warningsShown(text: string, settings: object, inviteeEmail: string) {
  const post = await create(ownerAuth, {
    items: [{ doc: doc(text) }],
    destinations: [{ accountId: accountA, publishType: 'post', settings }],
  });
  await requested(post);
  const link = await makeLink(maker.auth, [post.id], { inviteeEmail });
  const response = await asReviewer('GET', { cookie: await opened(link.token), path: 'posts' });
  expect(response.status).toBe(200);
  const body = await response.text();
  const [shown] = (JSON.parse(body) as { items: ReviewPostDto[] }).items;
  return { approval: shown?.approval, warnings: shown?.approval?.warnings, body };
}

describe('warnings on a review link', () => {
  it('show the reviewer what is odd in the text', async () => {
    const { warnings } = await warningsShown(
      'a\u200Bb https://x@evil.example',
      {},
      'a@outside.test',
    );
    expect(warnings).toEqual({
      complete: true,
      hiddenCharacters: 1,
      hiddenText: null,
      textDirection: false,
      links: [{ host: 'evil.example', typed: null, reasons: ['credentials'] }],
      settings: false,
    });
  });

  it('say that post text was too long to check, and nothing about settings', async () => {
    const post = await create(ownerAuth, {
      items: [{ doc: doc('PADDING') }],
      destinations: [{ accountId: accountA, publishType: 'post' }],
    });
    await requested(post);
    await lengthen(post);
    const link = await makeLink(maker.auth, [post.id], { inviteeEmail: 'f@outside.test' });
    const response = await asReviewer('GET', { cookie: await opened(link.token), path: 'posts' });
    const [shown] = ((await response.json()) as { items: ReviewPostDto[] }).items;
    expect(shown?.approval?.warnings).toMatchObject({ complete: false, settings: false });
    expect(shown?.approval?.hasUnseenSettings).toBe(false);
  });

  it('say that settings the page does not show hold plain text, without showing it', async () => {
    const titled = await warningsShown('Ahoj', { link: 'Unseen title' }, 'c@outside.test');
    expect(titled.approval?.hasUnseenSettings).toBe(true);
    expect(titled.body).not.toContain('Unseen title');
    const plain = await warningsShown('Ahoj', {}, 'd@outside.test');
    expect(plain.approval?.hasUnseenSettings).toBe(false);
  });

  it.each([true, false])(
    'count a switch among the unseen settings only when it is %s',
    async (loud) => {
      const { approval } = await warningsShown('@everyone', { loud }, 'e@outside.test');
      expect(approval?.hasUnseenSettings).toBe(loud);
    },
  );

  it.each(['https://secret-setting.example', 'https:bank.sk@secret-setting.example'])(
    'say that the settings hold a link without showing it: %s',
    async (link) => {
      const settings = { link };
      const { warnings, body } = await warningsShown('Ahoj', settings, 'b@outside.test');
      expect(warnings).toMatchObject({ links: [], settings: true });
      expect(body).not.toContain('secret-setting');
    },
  );
});
