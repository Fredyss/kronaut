import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { accountA, stopPosts } from '../../flow/posts/testing.ts';
import { createAnthropicModel } from './model/anthropic.ts';
import { answerOf, brief, instance, propose, spent, startAssistant } from './testing/rig.ts';

const KEY = 'sk-ant-canary-key';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAssistant(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function modelAnswering(status: number, body: string) {
  const seen: string[] = [];
  const http: HttpClient = {
    fetch: async (_url, init) => {
      seen.push(String(init?.body));
      return new Response(body, { status, headers: { 'content-type': 'application/json' } });
    },
    request: () => Promise.reject(new Error('not used')),
  };
  return { seen, model: createAnthropicModel({ apiKey: KEY, model: 'claude-haiku-5-5', http }) };
}

it('goes from a brief to a proposal through the AI company’s format', async () => {
  const post = { text: 'Nové menu je tu', channel_texts: [], alt_texts: [], time: null };
  const { seen, model } = modelAnswering(
    200,
    JSON.stringify({
      content: [{ type: 'text', text: JSON.stringify({ posts: [post] }) }],
      stop_reason: 'end_turn',
      usage: { input_tokens: 10_000, output_tokens: 1_000 },
    }),
  );
  const before = (await spent()) ?? 0;
  const answer = await answerOf(await propose(instance({ model }), brief([accountA])));
  expect(answer).toMatchObject({ status: 'proposed', proposals: [{ text: 'Nové menu je tu' }] });
  expect(((await spent()) ?? 0) - before).toBe(1_500);
  expect(seen).toHaveLength(1);
});

it('logs nothing of an answer that is cut off in the middle (SEC-01)', async () => {
  const body = {
    content: [{ type: 'text', text: '{"posts":[{"text":"canary-answer' }],
    stop_reason: 'end_turn',
    usage: { input_tokens: 10, output_tokens: 10 },
  };
  const server = instance({ model: modelAnswering(200, JSON.stringify(body)).model });
  const response = await propose(server, brief([accountA], { brief: 'canary-brief' }));
  expect(await answerOf(response)).toEqual({ status: 'failed', reason: 'unusable' });
  expect(server.logs.join('')).toContain('no_json');
  expect(server.logs.join('')).not.toContain('canary');
});

it('logs neither the key nor the prompt when the AI company repeats them (SEC-01)', async () => {
  const error = { type: 'error', error: { type: 'x', message: `canary-brief ${KEY}` } };
  const server = instance({ model: modelAnswering(400, JSON.stringify(error)).model });
  const body = brief([accountA], { brief: 'canary-brief' });
  const response = await propose(server, body);
  expect(await answerOf(response)).toEqual({ status: 'failed', reason: 'not_working' });
  expect(server.logs.join('')).toContain('http_400');
  expect(server.logs.join('')).not.toContain('canary');
});
