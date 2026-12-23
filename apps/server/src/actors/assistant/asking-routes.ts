import { visibleText } from '@kronaut/compose';
import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { AnswerSchema } from './answer.ts';
import { type AskDeps, ask } from './ask.ts';
import {
  BRIEF_MAX,
  CHANNELS_MAX,
  IMAGES_MAX,
  POSTS_MAX,
  type Question,
  TEXT_MAX,
  TEXTS_MAX,
} from './question.ts';
import { assistantOff } from './rights.ts';

const WRITTEN_FOR_MAX = 100;
const PATH = '/v1/workspaces/:workspaceId/assistant';
const Params = z.object({ workspaceId: z.string() });

function written(max: number) {
  return z
    .string()
    .max(max)
    .refine((text) => visibleText(text).trim() !== '', 'must not be empty');
}

function ids(max: number) {
  return z
    .array(z.string())
    .max(max)
    .refine((list) => new Set(list).size === list.length, 'must not repeat');
}

const OUTCOMES =
  'Session only. Needs an Idempotency-Key, which names one call: the same key and request answer again from that call for 15 minutes without a new cost, 409 conflict while it runs, and 409 idempotency_key_reused later or for another request. 422 assistant_off or cap_reached at workspace, 429 with Retry-After over a limit; neither makes a call. 200 with status failed is a call that ended without proposals; asking again needs a new key and may cost again. Nothing is saved or scheduled.';

const proposalsRoute = defineRoute({
  id: 'assistant.propose',
  method: 'POST',
  path: `${PATH}/proposals`,
  auth: ['session'],
  action: 'ai:generate',
  params: Params,
  body: z
    .strictObject({
      brief: written(BRIEF_MAX),
      channelIds: ids(CHANNELS_MAX).min(1),
      mediaIds: ids(IMAGES_MAX),
      posts: z.number().int().min(1).max(POSTS_MAX),
    })
    .refine(({ channelIds, posts }) => channelIds.length * posts <= TEXTS_MAX, {
      path: ['posts'],
      message: `posts times channels is at most ${TEXTS_MAX}`,
    }),
  response: AnswerSchema,
  idempotency: false,
  summary: 'Ask the assistant for post proposals',
  description: `Writes 1 to ${POSTS_MAX} proposals for channels of one brand, or for channels without a brand; posts times channels is at most ${TEXTS_MAX}. 422 brands_mixed at body.channelIds for channels of different brands, too_long at body.brief when the material doesn't fit. A restricted member can't send images. ${OUTCOMES}`,
  tags: ['assistant'],
});

const rewritesRoute = defineRoute({
  id: 'assistant.rewrite',
  method: 'POST',
  path: `${PATH}/rewrites`,
  auth: ['session'],
  action: 'ai:generate',
  params: Params,
  body: z.strictObject({
    text: written(TEXT_MAX),
    writtenForChannelIds: ids(WRITTEN_FOR_MAX).min(1),
    channelId: z.string(),
  }),
  response: AnswerSchema,
  idempotency: false,
  summary: 'Ask the assistant to rewrite a text for one channel',
  description: `Answers with one proposal that holds only a text. writtenForChannelIds are the channels the text is written for now; 422 other_brand when one of them belongs to another brand than channelId. ${OUTCOMES}`,
  tags: ['assistant'],
});

export function askingRoutes(deps: AskDeps | null): BoundRoute[] {
  const answer = async (ctx: RequestContext, workspace: string, question: Question) => {
    if (deps === null) throw assistantOff();
    const workspaceId = pathId('workspace', workspace);
    return { body: await ask(deps, { ctx, workspaceId, question }) };
  };
  return [
    bindRoute(proposalsRoute, ({ params, body }, ctx) =>
      answer(ctx, params.workspaceId, { kind: 'brief', ...body }),
    ),
    bindRoute(rewritesRoute, ({ params, body }, ctx) =>
      answer(ctx, params.workspaceId, { kind: 'rewrite', ...body }),
    ),
  ];
}
