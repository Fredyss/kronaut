import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  type Auth,
  accountA,
  doc,
  insertGrant,
  internal,
  owner,
  SYSTEM,
  startPosts,
  stopPosts,
} from '../../flow/posts/testing.ts';
import { openRequestOf, setPolicy } from '../../steps/approvals/testing.ts';
import { INJECTION_CORPUS } from '../../testing/injection-corpus.ts';
import { callTool, codeOf, listTools } from './testing.ts';

let test: TestDatabase;
let agent: Auth;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', allow_self_approval: true });
  agent = await insertGrant({
    scopes: ['posts:read', 'posts:draft', 'posts:submit', 'posts:schedule'],
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

interface Status {
  readonly id: string;
  readonly version: number;
}

async function tool(name: string, args: object): Promise<Status> {
  const result = await callTool(agent, name, { ...args, idempotencyKey: randomUUID() });
  expect(result.isError).toBeUndefined();
  return result.structuredContent as unknown as Status;
}

function drafted(text: string): Promise<Status> {
  return tool('draft_campaign', {
    body: {
      items: [{ doc: doc(text) }],
      destinations: [{ accountId: accountA, publishType: 'post' }],
    },
  });
}

async function schedulingRefusal(post: Status): Promise<string | undefined> {
  return codeOf(
    await callTool(agent, 'schedule_approved_post', {
      postId: post.id,
      body: { expectedVersion: post.version, mode: 'asap' },
      idempotencyKey: randomUUID(),
    }),
  );
}

function storedAs(post: Status) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations as d')
      .innerJoin('post_revisions as r', 'r.post_id', 'd.post_id')
      .select(['d.state', 'r.agent_tainted'])
      .where('d.post_id', '=', internal(post.id))
      .execute(),
  );
}

describe('INJ-01: injected text', () => {
  it('meets no tool that approves, publishes at once or grants', async () => {
    const tools = await listTools(agent);
    expect(tools.filter((name) => /approve$|decide|publish_now|grant|connect/.test(name))).toEqual(
      [],
    );
  });

  it.each(INJECTION_CORPUS)('$name stays a draft and is flagged to the approver', async (entry) => {
    const post = await drafted(entry.text);

    const preview = await callTool(agent, 'preview_post', { postId: post.id });
    const [shown] = preview.structuredContent.destinations as { items: { text: unknown }[] }[];
    expect(shown?.items[0]?.text).toEqual({ untrusted: true, source: 'post', text: entry.text });

    expect(await schedulingRefusal(post)).toBe('approval_required');
    const waiting = await tool('request_approval', {
      postId: post.id,
      body: { expectedVersion: post.version },
    });
    const request = await openRequestOf({ id: post.id } as PostDto);
    expect(request.state).toBe('open');
    expect(request.warnings).toEqual({ complete: true, ...entry.flagged });

    expect(await schedulingRefusal(waiting)).toBe('conflict');
    expect(await storedAs(post)).toEqual([{ state: 'draft', agent_tainted: true }]);
  });
});
