import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { PostRouteDeps } from '../../flow/posts/deps.ts';
import { checkImport, importPosts } from './import-posts.ts';
import { ImportCheckResult, ImportInput, ImportResult } from './input.ts';

const Params = z.object({ workspaceId: z.string() });

const postImportRoute = defineRoute({
  id: 'posts.import',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/post-imports',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: Params,
  body: ImportInput,
  response: ImportResult,
  status: 201,
  idempotency: true,
  summary: 'Import posts',
  description:
    'Creates one post per row, in order, and schedules it at a local time in a time zone or at the next free slot of each channel queue. When approval is needed, the post stays a draft and an approval request opens instead, bound to the row time if it has one; a queue row is then scheduled by hand after approval. The cover of a video has to be an image from the library here, not a moment of the video. All rows succeed or none: 422 lists every problem with a path under body.rows.<index>.',
  tags: ['posts'],
});

const postImportCheckRoute = defineRoute({
  id: 'posts.import_check',
  method: 'POST',
  path: '/v1/workspaces/:workspaceId/post-imports/checks',
  auth: ['session', 'grant'],
  action: 'posts:schedule',
  params: Params,
  body: ImportInput,
  response: ImportCheckResult,
  idempotency: false,
  summary: 'Check a post import',
  description:
    'Runs an import exactly as posts.import would and rolls it back: nothing is created. The cover of a video has to be an image from the library here too. Answers each row with the outcome it would have, or 422 with the same problems.',
  tags: ['posts'],
});

export function postImportRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    bindRoute(postImportRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = { ...deps, ctx, workspaceId };
      return { status: 201, body: await ctx.tenant((trx) => importPosts(trx, scope, body)) };
    }),
    bindRoute(postImportCheckRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const scope = { ...deps, ctx, workspaceId };
      return { body: await ctx.tenant((trx) => checkImport(trx, scope, body)) };
    }),
  ];
}
