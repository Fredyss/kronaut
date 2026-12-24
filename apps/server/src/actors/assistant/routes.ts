import { defineRoute } from '@kronaut/contract';
import { roleAllows } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { AI_COMPANY, DATA_KINDS, DATA_VERSION } from './data-list.ts';
import { optIn, optOut, readOptIn } from './opt-in.ts';

const PATH = '/v1/workspaces/:workspaceId/assistant';
const Params = z.object({ workspaceId: z.string() });

const AssistantSchema = z.object({
  configured: z.boolean(),
  on: z.boolean(),
  mayAsk: z.boolean(),
  company: z.string(),
  kinds: z.array(z.enum(DATA_KINDS)),
  dataVersion: z.number().int().positive(),
  enabledAt: z.iso.datetime().nullable(),
});

const assistantRoute = defineRoute({
  id: 'assistant.get',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'channels:read',
  params: Params,
  response: AssistantSchema,
  summary: 'Read whether the assistant is on',
  description:
    "configured is true once the operator has set a model key and a model is chosen. on is true only when the assistant is configured and an owner or admin has opted in to the current company and data list. mayAsk says whether the caller's role may ask the assistant; whoever offers the assistant needs both on and mayAsk. company and kinds name who gets the data and which kinds; dataVersion is the version of that list. enabledAt is when the stored opt-in was given, or null without one. An opt-in whose company or data list is no longer the current one keeps its enabledAt while on is false, until someone confirms again. Session only.",
  tags: ['assistant'],
});

const assistantUpdateRoute = defineRoute({
  id: 'assistant.update',
  method: 'PUT',
  path: PATH,
  auth: ['session'],
  action: 'settings:write',
  params: Params,
  body: z.discriminatedUnion('on', [
    z.strictObject({
      on: z.literal(true),
      company: z.string().max(64),
      dataVersion: z.number().int().positive(),
    }),
    z.strictObject({ on: z.literal(false) }),
  ]),
  response: AssistantSchema,
  idempotency: true,
  summary: 'Turn the assistant on or off',
  description:
    'Owners and admins only, session only. Turning it on names the company and the data list version the person saw: 409 when either is no longer current, so the page has to show the new list first. 422 not_configured at body.on when the operator has set no model key or no model is chosen. Turning it on again under the same company and list changes nothing. Turning it off deletes the opt-in and keeps saved drafts; it works on a server that is not configured too.',
  tags: ['assistant'],
});

export interface AssistantRouteDeps {
  readonly configured: boolean;
}

function mayAsk({ principal }: RequestContext): boolean {
  return principal?.kind === 'user' && roleAllows(principal.role, 'ai:generate');
}

export function assistantRoutes({ configured }: AssistantRouteDeps): BoundRoute[] {
  const state = async (trx: TenantDb, ctx: RequestContext, workspaceId: string) => {
    const stored = await readOptIn(trx, workspaceId);
    return {
      configured,
      on: configured && stored?.current === true,
      mayAsk: mayAsk(ctx),
      company: AI_COMPANY,
      kinds: [...DATA_KINDS],
      dataVersion: DATA_VERSION,
      enabledAt: stored?.enabledAt.toISOString() ?? null,
    };
  };
  return [
    bindRoute(assistantRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      // The answer is about the workspace and holds no channel, so a restricted member gets the same one.
      ctx.readScope('channels:read', workspaceId).entryGate();
      return { body: await ctx.tenant((trx) => state(trx, ctx, workspaceId)) };
    }),
    bindRoute(assistantUpdateRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('settings:write', { workspaceId });
      if (body.on && !configured) {
        throw new HttpError('unprocessable', 'The operator has to set up the assistant first.', {
          details: [{ path: 'body.on', code: 'not_configured' }],
        });
      }
      if (body.on && (body.company !== AI_COMPANY || body.dataVersion !== DATA_VERSION)) {
        throw new HttpError('conflict', 'The company or the list of data has changed.');
      }
      return {
        body: await ctx.tenant(async (trx) => {
          if (body.on) await optIn(trx, ctx, workspaceId);
          else await optOut(trx, ctx, workspaceId);
          return await state(trx, ctx, workspaceId);
        }),
      };
    }),
  ];
}
