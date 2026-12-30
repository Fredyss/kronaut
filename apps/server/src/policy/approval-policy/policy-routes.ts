import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute, type RequestContext } from '../../base/http/request.ts';
import { workspacePolicy } from './policy.ts';
import {
  ApprovalPolicySchema,
  deletePolicy,
  listPolicies,
  PolicyBody,
  type PolicyInput,
  PolicyValues,
  type PolicyWrite,
  requireBrand,
  savePolicy,
  valuesOf,
} from './policy-store.ts';

const PATH = '/v1/workspaces/:workspaceId/approval-policy';
const WorkspaceParams = z.object({ workspaceId: z.string() });
const BrandParams = z.object({ workspaceId: z.string(), brandId: z.string() });
const WRITE_NOTE =
  'Owners and admins only. Existing approval requests and destinations keep what they were bound to: a stricter policy applies when a destination is claimed, a looser one never approves anything by itself. A stale expectedVersion is 409.';

const policyRoute = defineRoute({
  id: 'approvals.policy',
  method: 'GET',
  path: PATH,
  auth: ['session', 'grant'],
  action: 'posts:read',
  params: WorkspaceParams,
  response: z.object({
    workspace: ApprovalPolicySchema.nullable(),
    brands: z.array(ApprovalPolicySchema),
    effective: PolicyValues,
  }),
  summary: "Read the workspace's approval policy",
  description:
    'The workspace policy (null when there is none), the brand overrides, and the policy that applies to a post without a brand. With no workspace policy the strictest default applies: approval required, no self-approval, no approvals through review links, tolerance 0.',
  tags: ['approvals'],
});

const policyUpdateRoute = defineRoute({
  id: 'approvals.policy_update',
  method: 'PUT',
  path: PATH,
  auth: ['session'],
  action: 'policy:write',
  params: WorkspaceParams,
  body: PolicyBody,
  response: ApprovalPolicySchema,
  idempotency: true,
  summary: "Set the workspace's approval policy",
  description: WRITE_NOTE,
  tags: ['approvals'],
});

const brandPolicyUpdateRoute = defineRoute({
  id: 'approvals.brand_policy_update',
  method: 'PUT',
  path: `${PATH}/brands/:brandId`,
  auth: ['session'],
  action: 'policy:write',
  params: BrandParams,
  body: PolicyBody,
  response: ApprovalPolicySchema,
  idempotency: true,
  summary: "Set a brand's approval policy override",
  description: `${WRITE_NOTE} 404 when the brand is not in the workspace.`,
  tags: ['approvals'],
});

const brandPolicyDeleteRoute = defineRoute({
  id: 'approvals.brand_policy_delete',
  method: 'DELETE',
  path: `${PATH}/brands/:brandId`,
  auth: ['session'],
  action: 'policy:write',
  params: BrandParams,
  response: z.undefined(),
  status: 204,
  idempotency: true,
  summary: "Remove a brand's approval policy override",
  description:
    "The brand's posts fall back to the workspace policy. Owners and admins only; 404 when the brand has no override.",
  tags: ['approvals'],
});

function brandWrite(params: z.output<typeof BrandParams>, action: string) {
  return {
    workspaceId: pathId('workspace', params.workspaceId),
    brandId: pathId('brand', params.brandId),
    action,
  };
}

// In the transaction of the change, for what stops when the rules get stricter.
export interface PolicyRouteDeps {
  readonly onChanged: (trx: TenantDb, workspaceId: string) => Promise<void>;
}

function save(
  { onChanged }: PolicyRouteDeps,
  ctx: RequestContext,
  write: PolicyWrite,
  body: PolicyInput,
) {
  return ctx.tenant(async (trx) => {
    ctx.authorize('policy:write', { workspaceId: write.workspaceId });
    if (write.brandId !== null) await requireBrand(trx, write.workspaceId, write.brandId);
    const saved = await savePolicy(trx, ctx, write, body);
    await onChanged(trx, write.workspaceId);
    return saved;
  });
}

export function policyRoutes(deps: PolicyRouteDeps): BoundRoute[] {
  return [
    bindRoute(policyRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const body = await ctx.tenant(async (trx) => {
        const scope = ctx.readScope('posts:read', workspaceId).filter();
        const stored = await listPolicies(trx, workspaceId, scope);
        return { ...stored, effective: valuesOf(await workspacePolicy(trx, workspaceId)) };
      });
      return { body };
    }),
    bindRoute(policyUpdateRoute, async ({ params, body }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      const write = { workspaceId, brandId: null, action: policyUpdateRoute.id };
      return { body: await save(deps, ctx, write, body) };
    }),
    bindRoute(brandPolicyUpdateRoute, async ({ params, body }, ctx) => {
      return { body: await save(deps, ctx, brandWrite(params, brandPolicyUpdateRoute.id), body) };
    }),
    bindRoute(brandPolicyDeleteRoute, async ({ params }, ctx) => {
      const write = brandWrite(params, brandPolicyDeleteRoute.id);
      await ctx.tenant(async (trx) => {
        ctx.authorize('policy:write', { workspaceId: write.workspaceId });
        await requireBrand(trx, write.workspaceId, write.brandId);
        await deletePolicy(trx, ctx, write);
        await deps.onChanged(trx, write.workspaceId);
      });
      return { body: undefined };
    }),
  ];
}
