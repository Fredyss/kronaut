import type { TenantDb } from '@kronaut/db';

export interface PolicySource {
  readonly id: string;
  readonly version: number;
}

export interface EffectivePolicy {
  readonly id: string | null;
  readonly version: number | null;
  readonly mode: 'none' | 'required';
  readonly requiredApprovals: number;
  readonly allowSelfApproval: boolean;
  readonly allowReviewerLinks: boolean;
  readonly rescheduleToleranceMin: number;
  readonly sources: readonly PolicySource[];
}

export interface PolicyRow {
  readonly id: string;
  readonly version: number;
  readonly mode: string;
  readonly required_approvals: number;
  readonly allow_self_approval: boolean;
  readonly allow_reviewer_links: boolean;
  readonly reschedule_tolerance_min: number;
}

export const STRICTEST_POLICY: EffectivePolicy = {
  id: null,
  version: null,
  mode: 'required',
  requiredApprovals: 1,
  allowSelfApproval: false,
  allowReviewerLinks: false,
  rescheduleToleranceMin: 0,
  sources: [],
};

export function policyOf(row: PolicyRow | undefined): EffectivePolicy {
  if (row === undefined) return STRICTEST_POLICY;
  return {
    id: row.id,
    version: row.version,
    mode: row.mode === 'none' ? 'none' : 'required',
    requiredApprovals: row.required_approvals,
    allowSelfApproval: row.allow_self_approval,
    allowReviewerLinks: row.allow_reviewer_links,
    rescheduleToleranceMin: row.reschedule_tolerance_min,
    sources: [{ id: row.id, version: row.version }],
  };
}

interface ScopedPolicyRow extends PolicyRow {
  readonly brand_id: string | null;
}

function combined(sources: readonly EffectivePolicy[]): EffectivePolicy {
  const required = sources.filter((source) => source.mode === 'required');
  const counted = required.length > 0 ? required : sources;
  const ids = new Set(sources.map((source) => source.id));
  const named = new Map(sources.flatMap((s) => s.sources).map((s) => [s.id, s]));
  const [only] = sources;
  const single = ids.size === 1 && only !== undefined;
  return {
    id: single ? only.id : null,
    version: single ? only.version : null,
    mode: required.length > 0 ? 'required' : 'none',
    requiredApprovals: Math.max(1, ...counted.map((source) => source.requiredApprovals)),
    allowSelfApproval: sources.every((source) => source.allowSelfApproval),
    allowReviewerLinks: sources.every((source) => source.allowReviewerLinks),
    rescheduleToleranceMin: Math.min(...sources.map((source) => source.rescheduleToleranceMin)),
    sources: [...named.values()],
  };
}

export function combinePolicies(
  brands: readonly (string | null)[],
  rows: readonly ScopedPolicyRow[],
): EffectivePolicy {
  const workspace = rows.find((row) => row.brand_id === null);
  const brandRow = (brandId: string | null) =>
    (brandId === null ? undefined : rows.find((row) => row.brand_id === brandId)) ?? workspace;
  const keys = brands.length === 0 ? [null] : [...new Set(brands)];
  return combined(keys.map((brandId) => policyOf(brandRow(brandId))));
}

const POLICY_COLUMNS = [
  'brand_id',
  'id',
  'version',
  'mode',
  'required_approvals',
  'allow_self_approval',
  'allow_reviewer_links',
  'reschedule_tolerance_min',
] as const;

export async function workspacePolicy(
  trx: TenantDb,
  workspaceId: string,
): Promise<EffectivePolicy> {
  const row = await trx
    .selectFrom('approval_policies')
    .select(POLICY_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where('brand_id', 'is', null)
    .executeTakeFirst();
  return policyOf(row);
}

// A canceled destination doesn't count, except the one named here: its video can be live and its cover still open.
export async function postPolicies(
  trx: TenantDb,
  workspaceId: string,
  postIds: readonly string[],
  destinationId: string | null = null,
): Promise<Map<string, EffectivePolicy>> {
  if (postIds.length === 0) return new Map();
  const destinations = await trx
    .selectFrom('post_destinations as d')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .select(['d.post_id', 'a.brand_id'])
    .distinct()
    .where('d.workspace_id', '=', workspaceId)
    .where('d.post_id', 'in', postIds)
    .where((eb) => eb.or([eb('d.state', '<>', 'canceled'), eb('d.id', '=', destinationId)]))
    .execute();
  const brandIds = destinations.map((row) => row.brand_id).filter((brandId) => brandId !== null);
  const rows = await trx
    .selectFrom('approval_policies')
    .select(POLICY_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where((eb) =>
      brandIds.length === 0
        ? eb('brand_id', 'is', null)
        : eb.or([eb('brand_id', 'is', null), eb('brand_id', 'in', brandIds)]),
    )
    .execute();
  const brandsOf = (postId: string) =>
    destinations.filter((row) => row.post_id === postId).map((row) => row.brand_id);
  return new Map(postIds.map((postId) => [postId, combinePolicies(brandsOf(postId), rows)]));
}

export async function postPolicy(
  trx: TenantDb,
  workspaceId: string,
  postId: string,
  destinationId?: string,
): Promise<EffectivePolicy> {
  const policies = await postPolicies(trx, workspaceId, [postId], destinationId);
  return policies.get(postId) ?? STRICTEST_POLICY;
}

export function policySnapshot(policy: EffectivePolicy): string {
  return JSON.stringify({
    id: policy.id,
    version: policy.version,
    mode: policy.mode,
    required_approvals: policy.requiredApprovals,
    allow_self_approval: policy.allowSelfApproval,
    allow_reviewer_links: policy.allowReviewerLinks,
    reschedule_tolerance_min: policy.rescheduleToleranceMin,
  });
}

export async function channelPolicy(
  trx: TenantDb,
  workspaceId: string,
  brandId: string | null,
): Promise<EffectivePolicy> {
  const rows = await trx
    .selectFrom('approval_policies')
    .select(POLICY_COLUMNS)
    .where('workspace_id', '=', workspaceId)
    .where((eb) =>
      brandId === null
        ? eb('brand_id', 'is', null)
        : eb.or([eb('brand_id', 'is', null), eb('brand_id', '=', brandId)]),
    )
    .execute();
  return combinePolicies([brandId], rows);
}
