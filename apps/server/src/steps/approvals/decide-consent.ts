import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { IssueDetail } from '../../base/http/errors.ts';
import { unprocessable } from '../../base/http/issues.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import {
  type ConsentGiven,
  type ConsentSchema,
  consentSchemaOf,
  missingConsent,
  parseConsent,
} from '../../policy/approval-policy/consent/consent-settings.ts';
import { recordConsent } from '../../policy/approval-policy/consent/record.ts';

export interface ApprovalConsent {
  readonly destinationId: string;
  readonly contentHash: Buffer;
  readonly contentHashV: number;
  readonly settings: unknown;
}

export interface ConsentDecision {
  readonly workspaceId: string;
  readonly requestId: string;
  readonly decision: 'approve' | 'reject' | 'request_changes';
  readonly given: ConsentGiven | undefined;
}

function requestDestinations(trx: TenantDb, workspaceId: string, requestId: string) {
  return trx
    .selectFrom('approval_request_destinations as ard')
    .innerJoin('post_destinations as d', (join) =>
      join
        .onRef('d.workspace_id', '=', 'ard.workspace_id')
        .onRef('d.id', '=', 'ard.destination_id'),
    )
    .innerJoin('approval_requests as r', (join) =>
      join.onRef('r.workspace_id', '=', 'ard.workspace_id').onRef('r.id', '=', 'ard.request_id'),
    )
    .select(['ard.destination_id', 'ard.content_hash', 'r.content_hash_v', 'd.provider'])
    .where('ard.workspace_id', '=', workspaceId)
    .where('ard.request_id', '=', requestId)
    .orderBy('ard.destination_id')
    .execute();
}

type RequestDestination = Awaited<ReturnType<typeof requestDestinations>>[number];

type Checked = ApprovalConsent | { readonly details: readonly IssueDetail[] };

function checkOne(
  schema: ConsentSchema,
  row: RequestDestination,
  value: unknown,
  path: string,
): Checked {
  if (value === undefined) return { details: missingConsent(schema, path) };
  const parsed = parseConsent(schema, value, path);
  if (parsed.kind === 'invalid') return { details: parsed.details };
  return {
    destinationId: row.destination_id,
    contentHash: row.content_hash,
    contentHashV: row.content_hash_v,
    settings: parsed.settings,
  };
}

// ADR-0087: an approve decision carries the choices for every destination whose provider needs consent.
export async function approvalConsents(
  trx: TenantDb,
  providers: ProviderRegistry,
  decided: ConsentDecision,
): Promise<ApprovalConsent[]> {
  const { given } = decided;
  if (decided.decision !== 'approve') {
    if (given !== undefined) throw unprocessable([{ path: 'body.consent', code: 'not_supported' }]);
    return [];
  }
  const rows = await requestDestinations(trx, decided.workspaceId, decided.requestId);
  const details: IssueDetail[] = [];
  const consents: ApprovalConsent[] = [];
  const keys = new Set<string>();
  for (const row of rows) {
    const schema = consentSchemaOf(providers, row.provider);
    if (schema === undefined) continue;
    const key = encodePublicId('destination', row.destination_id);
    keys.add(key);
    const checked = checkOne(schema, row, given?.[key], `body.consent.${key}`);
    if ('details' in checked) details.push(...checked.details);
    else consents.push(checked);
  }
  for (const key of Object.keys(given ?? {})) {
    if (!keys.has(key)) details.push({ path: `body.consent.${key}`, code: 'destination_missing' });
  }
  if (details.length > 0) throw unprocessable(details);
  return consents;
}

export async function recordApprovalConsents(
  trx: TenantDb,
  decided: Pick<ConsentDecision, 'workspaceId' | 'requestId'>,
  userId: string,
  consents: readonly ApprovalConsent[],
): Promise<void> {
  for (const consent of consents) {
    await recordConsent(trx, {
      workspaceId: decided.workspaceId,
      destinationId: consent.destinationId,
      contentHash: consent.contentHash,
      contentHashV: consent.contentHashV,
      settings: consent.settings,
      userId,
      requestId: decided.requestId,
    });
  }
}
