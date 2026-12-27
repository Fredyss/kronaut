import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  accountB,
  CLI,
  create,
  doc,
  internal,
  owner,
  ownerAuth,
  readyMedia,
  requested,
  savedText,
  sign,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { addMember, decided, type Member, openRequestOf, setPolicy } from './testing.ts';

const CLEAN = {
  complete: true,
  hiddenCharacters: 0,
  hiddenText: null,
  textDirection: false,
  links: [],
};

let test: TestDatabase;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('warned', true);
  await setPolicy({ mode: 'required', allow_self_approval: false });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function withText(text: string, more: object = {}) {
  return {
    items: [{ doc: doc(text) }],
    destinations: [{ accountId: accountA, publishType: 'post', ...more }],
  };
}

async function sent(body: object): Promise<PostDto> {
  return await requested(await create(ownerAuth, body));
}

async function warningsOf(body: object) {
  return (await openRequestOf(await sent(body))).warnings;
}

async function breakSnapshot(post: PostDto): Promise<void> {
  await owner.withActor(CLI, async (trx) => {
    await sql`alter table post_revisions disable trigger trg_revision_immutable`.execute(trx);
    const broken = await sql`
      update post_revisions set snapshot = jsonb_set(snapshot, '{destinations,0,publishType}', '"gone"')
      where post_id = ${internal(post.id)}
    `.execute(trx);
    expect(Number(broken.numAffectedRows)).toBe(1);
    await sql`alter table post_revisions enable trigger trg_revision_immutable`.execute(trx);
  });
}

describe('warnings on an approval request', () => {
  it('stay empty for ordinary text', async () => {
    expect(await warningsOf(withText('Dnes otvárame o 9:00 👩🏽‍💻'))).toEqual(CLEAN);
  });

  it('cover the text, the first comment, the alt text and every variant', async () => {
    const warnings = await warningsOf({
      items: [
        {
          doc: doc('Viac na https://bank.sk'),
          media: [{ mediaId: readyMedia, altText: 'alt https://x@alt.example' }],
        },
        { role: 'comment', doc: doc('he\u200Bllo') },
      ],
      variants: [{ items: [{ doc: doc('https://variant.sk a\u202Eb') }] }],
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post', variant: 0 },
      ],
    });
    expect(warnings).toEqual({
      ...CLEAN,
      hiddenCharacters: 1,
      textDirection: true,
      links: [
        { host: 'alt.example', typed: null, reasons: ['credentials'] },
        { host: 'bank.sk', typed: null, reasons: [] },
        { host: 'variant.sk', typed: null, reasons: [] },
      ],
    });
  });

  it.each([
    'https://bank.sk@evil.example',
    'https:bank.sk@evil.example',
    'https://bank.sk\n@evil.example',
    'https:bank.sk@evil.example/ evil.example',
  ])('cover the network settings, read as the network reads them: %j', async (link) => {
    const warnings = await warningsOf(withText('Ahoj', { settings: { link } }));
    expect(warnings?.links[0]).toEqual({
      host: 'evil.example',
      typed: null,
      reasons: ['credentials'],
    });
  });

  it('raise nothing about an ordinary settings link with accents in its host', async () => {
    const settings = { link: 'https://čaj.example/ponuka' };
    const warnings = await warningsOf(withText('Ahoj', { settings }));
    expect(warnings?.links).toEqual([
      { host: new URL(settings.link).host, typed: 'čaj.example', reasons: [] },
    ]);
  });

  it('cover the channel signature the request froze', async () => {
    const { id } = await savedText('https://podpis.sk');
    await sign(id);
    const warnings = await warningsOf(withText('Ahoj'));
    await sign(null);
    expect(warnings?.links.map((link) => link.host)).toEqual(['podpis.sk']);
  });

  it('keep a hidden instruction whole when a thread repeats a part of it', async () => {
    const hidden = (text: string) =>
      String.fromCodePoint(...[...Buffer.from(text)].map((code) => 0xe0000 + code));
    const [first, ...rest] = ['do', ' not ', 'do'].map((part) => doc(`a${hidden(part)}`));
    const warnings = await warningsOf({
      items: [{ doc: first }, ...rest.map((part) => ({ role: 'thread', doc: part }))],
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post' },
      ],
    });
    expect(warnings).toMatchObject({ hiddenCharacters: 9, hiddenText: 'do  not  do' });
  });

  it('count hidden text once when channels differ only in their signature', async () => {
    const [first, second] = [await savedText('Podpis A'), await savedText('Podpis B')];
    await sign(first.id);
    await sign(second.id, accountB);
    const warnings = await warningsOf({
      items: [{ doc: doc('he\u200Bllo') }],
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post' },
      ],
    });
    await sign(null);
    await sign(null, accountB);
    expect(warnings?.hiddenCharacters).toBe(1);
  });

  it('say so when a destination cannot be read, and keep what the others hold', async () => {
    const post = await sent({
      items: [{ doc: doc('https://bank.sk') }],
      destinations: [
        { accountId: accountA, publishType: 'post' },
        { accountId: accountB, publishType: 'post' },
      ],
    });
    await breakSnapshot(post);
    expect((await openRequestOf(post)).warnings).toEqual({
      ...CLEAN,
      complete: false,
      links: [{ host: 'bank.sk', typed: null, reasons: [] }],
    });
  });

  it('never block the first of two approvals, even for a host cut inside an emoji', async () => {
    await setPolicy({ mode: 'required', required_approvals: 2, allow_self_approval: false });
    const post = await sent(withText(`https://${'a'.repeat(252)}😀`));
    const after = await decided(await openRequestOf(post), 'approve', approver.auth);
    await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
    expect(after.state).toBe('open');
    expect(after.warnings?.links).toHaveLength(1);
  });

  it('never block the approval, and end with the request', async () => {
    const request = await openRequestOf(await sent(withText('https://bank.sk@evil.example')));
    expect(request.warnings?.links[0]?.reasons).toEqual(['credentials']);
    const after = await decided(request, 'approve', approver.auth);
    expect(after.state).toBe('approved');
    expect(after.warnings).toBeNull();
  });
});
