import { defineRoute, ZipBodySchema } from '@kronaut/contract';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';
import { pathId } from '../../base/http/params.ts';
import { requireRecentReauth } from '../../base/http/recent-reauth.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { openExport } from './download.ts';
import type { ExportFiles } from './files.ts';
import { EXPORTS_PER_DAY, listExports, requestExport } from './requests.ts';
import {
  EXPORT_ERRORS,
  EXPORT_STATES,
  type ExportRef,
  KEEP_FILE_DAYS,
  KEEP_ROW_DAYS,
  removeExport,
} from './store.ts';

const PATH = '/v1/workspaces/:workspaceId/exports';
const EXPORT_PATH = `${PATH}/:exportId`;
const REAUTH = 'Needs a password confirmed within the last 10 minutes (403 reauth_required).';

const WorkspaceParams = z.object({ workspaceId: z.string() });
const ExportParams = z.object({ workspaceId: z.string(), exportId: z.string() });
const ExportSchema = z.object({
  id: z.string(),
  state: z.enum(EXPORT_STATES),
  error: z.enum(EXPORT_ERRORS).nullable(),
  bytes: z.number().int().positive().nullable(),
  requestedBy: z.string().nullable(),
  createdAt: z.iso.datetime(),
  finishedAt: z.iso.datetime().nullable(),
  expiresAt: z.iso.datetime().nullable(),
});

const exportListRoute = defineRoute({
  id: 'workspace_exports.list',
  method: 'GET',
  path: PATH,
  auth: 'session',
  action: 'workspace:export',
  params: WorkspaceParams,
  response: z.object({ items: z.array(ExportSchema) }),
  summary: 'List the exports of a workspace',
  description: `The exports of the last ${KEEP_ROW_DAYS} days, newest first. Owners only.`,
  tags: ['workspace'],
});

const exportCreateRoute = defineRoute({
  id: 'workspace_exports.create',
  method: 'POST',
  path: PATH,
  auth: 'session',
  action: 'workspace:export',
  params: WorkspaceParams,
  response: ExportSchema,
  status: 202,
  idempotency: true,
  summary: 'Make an export of a workspace',
  description: `Queues a zip with the data and media of the workspace. Every owner gets an email when it is ready, and the file is deleted ${KEEP_FILE_DAYS} days later, or earlier: once a newer export is ready, or when data in it has to be deleted. While one is being made, another is 409 conflict; more than ${EXPORTS_PER_DAY} in 24 hours is 429 rate_limited. ${REAUTH} Owners only.`,
  tags: ['workspace'],
});

const exportFileRoute = defineRoute({
  id: 'workspace_exports.download',
  method: 'GET',
  path: `${EXPORT_PATH}/file`,
  auth: 'session',
  action: 'workspace:export',
  params: ExportParams,
  response: ZipBodySchema,
  responseEncoding: 'zip',
  summary: 'Download an export of a workspace',
  description: `The zip of an export that is \`ready\`; anything else is 404. ${REAUTH} Owners only.`,
  tags: ['workspace'],
});

const exportDeleteRoute = defineRoute({
  id: 'workspace_exports.delete',
  method: 'DELETE',
  path: EXPORT_PATH,
  auth: 'session',
  action: 'workspace:export',
  params: ExportParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: 'Delete the file of an export',
  description:
    'The export stays in the list as `expired`. One that is still being made is 409 conflict. Owners only.',
  tags: ['workspace'],
});

function exportRef(params: z.output<typeof ExportParams>): ExportRef {
  return {
    workspaceId: pathId('workspace', params.workspaceId),
    id: pathId('workspaceExport', params.exportId),
  };
}

export function workspaceExportRoutes(files: ExportFiles): BoundRoute[] {
  return [
    bindRoute(exportListRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('workspace:export', { workspaceId });
      return { body: { items: await ctx.tenant((trx) => listExports(trx, workspaceId)) } };
    }),
    bindRoute(exportCreateRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('workspace:export', { workspaceId });
      requireRecentReauth(ctx);
      const { principal } = ctx;
      if (principal?.kind !== 'user') throw new HttpError('forbidden', 'Only an owner may export.');
      const { userId } = principal;
      return { body: await ctx.tenant((trx) => requestExport(trx, ctx, workspaceId, userId)) };
    }),
    bindRoute(exportFileRoute, async ({ params }, ctx) => {
      const ref = exportRef(params);
      ctx.authorize('workspace:export', { workspaceId: ref.workspaceId });
      requireRecentReauth(ctx);
      return { body: await openExport(ctx, files, ref) };
    }),
    bindRoute(exportDeleteRoute, async ({ params }, ctx) => {
      const ref = exportRef(params);
      ctx.authorize('workspace:export', { workspaceId: ref.workspaceId });
      await ctx.tenant((trx) => removeExport(trx, ctx, files, ref));
      return { body: undefined };
    }),
  ];
}
