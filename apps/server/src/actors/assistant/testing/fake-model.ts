import type { Model, ModelResult, Prompt } from '../model/model.ts';
import type { AssistantSetup } from '../setup.ts';

export interface Asked {
  readonly prompt: Prompt;
  readonly images: readonly Uint8Array[];
}

export type Reply = (asked: Asked, signal: AbortSignal) => ModelResult | Promise<ModelResult>;

export const FAKE_MOST = 1_000_000;
export const FAKE_COST = { microUsd: 200_000, tokens: { input: 1_000, output: 500 } };

export function proposing(...posts: readonly object[]): Reply {
  const plain = { text: 'A new post', channel_texts: [], alt_texts: [], time: null };
  const answer = {
    posts: (posts.length === 0 ? [{}] : posts).map((post) => ({ ...plain, ...post })),
  };
  return () => ({ answer, cost: FAKE_COST, cause: 'answered' });
}

export interface FakeModel extends Model {
  readonly asked: Asked[];
  reply: Reply;
}

export function fakeModel(): FakeModel {
  const fake: FakeModel = {
    name: 'fake-model',
    asked: [],
    reply: proposing(),
    most: () => FAKE_MOST,
    async ask(prompt, images, signal) {
      const asked = { prompt, images };
      fake.asked.push(asked);
      return await fake.reply(asked, signal);
    },
  };
  return fake;
}

export function fakeAssistant(
  model: Model = fakeModel(),
  options: Partial<AssistantSetup> = {},
): AssistantSetup {
  return { model, monthlyCapUsd: null, ...options };
}
