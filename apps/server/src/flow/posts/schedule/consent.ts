import { CONTENT_HASH_V } from '@kronaut/compose';
import { decodePublicId, type Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError, type IssueDetail } from '../../../base/http/errors.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import {
  type ConsentGiven,
  type ConsentSchema,
  consentSchemaOf,
  missingConsent,
  parseConsent,
} from '../../../policy/approval-policy/consent/consent-settings.ts';
import { countedConsent } from '../../../policy/approval-policy/consent/counted.ts';
import { recordConsent } from '../../../policy/approval-policy/consent/record.ts';
import type { Binding } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import type { Frozen } from './freeze.ts';
import { preflightFailed } from './preflight.ts';
import type { Target } from './targets.ts';

export interface ConsentScope {
  readonly providers: ProviderRegistry;
  readonly workspaceId: string;
  readonly principal: Principal;
  readonly given: ConsentGiven | undefined;
  readonly kept: (target: Target) => string | null;
}

interface ConsentTarget extends Target {
  readonly schema: ConsentSchema;
  readonly kept: string | null;
}

export interface ScheduleConsent {
  readonly targets: readonly ConsentTarget[];
  readonly given: ReadonlyMap<string, unknown>;
  readonly workspaceId: string;
  readonly userId: string | null;
}

const KEY_CONSENT = 'Only a person signed in can give consent; an API key cannot.';
const BOUND_CONSENT = 'Consent for a destination an approval binds comes only from that approval.';

function consentTargets(scope: ConsentScope, targets: readonly Target[]): ConsentTarget[] {
  return targets.flatMap((target) => {
    const schema = consentSchemaOf(scope.providers, target.row.provider);
    return schema === undefined ? [] : [{ ...target, schema, kept: scope.kept(target) }];
  });
}

function parseGiven(
  given: ConsentGiven,
  targets: readonly ConsentTarget[],
): ReadonlyMap<string, unknown> {
  const details: IssueDetail[] = [];
  const parsed = new Map<string, unknown>();
  for (const [key, value] of Object.entries(given)) {
    const path = `body.consent.${key}`;
    const id = decodePublicId('destination', key);
    const target = targets.find((candidate) => candidate.row.id === id);
    if (target === undefined) {
      details.push({ path, code: 'destination_missing' });
      continue;
    }
    const result = parseConsent(target.schema, value, path);
    if (result.kind === 'invalid') details.push(...result.details);
    else parsed.set(target.row.id, result.settings);
  }
  if (details.length > 0) throw unprocessable(details);
  return parsed;
}

export function scheduleConsent(scope: ConsentScope, targets: readonly Target[]): ScheduleConsent {
  const consenting = consentTargets(scope, targets);
  const { principal, given, workspaceId } = scope;
  const userId = principal.kind === 'user' ? principal.userId : null;
  if (given === undefined) return { targets: consenting, given: new Map(), workspaceId, userId };
  if (userId === null) throw new HttpError('forbidden', KEY_CONSENT);
  return { targets: consenting, given: parseGiven(given, consenting), workspaceId, userId };
}

function frozenHash(frozen: readonly Frozen[], id: string): Buffer {
  const f = frozen.find((candidate) => candidate.id === id);
  if (f === undefined) throw new Error(`destination ${id} was not frozen`);
  return f.contentHash;
}

async function counts(
  trx: TenantDb,
  consent: ScheduleConsent,
  target: ConsentTarget,
  query: { readonly requestId: string | null; readonly contentHash: Buffer },
): Promise<boolean> {
  const counted = await countedConsent(trx, {
    workspaceId: consent.workspaceId,
    destinationId: target.row.id,
    contentHashV: CONTENT_HASH_V,
    ...query,
  });
  return counted !== undefined;
}

function missing(target: ConsentTarget): IssueDetail[] {
  return missingConsent(target.schema, `destinations.${target.index}.consent`);
}

// Runs before the approval check, so a bound destination without its approver's consent is setting_required.
export async function checkKeptConsent(
  trx: TenantDb,
  consent: ScheduleConsent,
  frozen: readonly Frozen[],
): Promise<void> {
  const details: IssueDetail[] = [];
  for (const target of consent.targets) {
    if (target.kept === null) continue;
    if (consent.given.has(target.row.id)) throw new HttpError('forbidden', BOUND_CONSENT);
    const query = { requestId: target.kept, contentHash: frozenHash(frozen, target.row.id) };
    if (!(await counts(trx, consent, target, query))) details.push(...missing(target));
  }
  if (details.length > 0) throw preflightFailed(details);
}

async function settleUnbound(
  trx: TenantDb,
  consent: ScheduleConsent,
  target: ConsentTarget,
  contentHash: Buffer,
): Promise<IssueDetail[]> {
  if (consent.given.has(target.row.id) && consent.userId !== null) {
    await recordConsent(trx, {
      workspaceId: consent.workspaceId,
      destinationId: target.row.id,
      contentHash,
      contentHashV: CONTENT_HASH_V,
      settings: consent.given.get(target.row.id),
      userId: consent.userId,
      requestId: null,
    });
    return [];
  }
  const query = { requestId: null, contentHash };
  return (await counts(trx, consent, target, query)) ? [] : missing(target);
}

// Runs after the destinations are frozen, as a schedule row must match the destination's frozen hash.
export async function settleConsent(
  trx: TenantDb,
  consent: ScheduleConsent,
  frozen: readonly Frozen[],
  bindings: ReadonlyMap<string, Binding>,
): Promise<void> {
  const details: IssueDetail[] = [];
  for (const target of consent.targets) {
    if (target.kept !== null) continue;
    if (bindings.has(target.row.id)) {
      if (consent.given.has(target.row.id)) throw new HttpError('forbidden', BOUND_CONSENT);
      continue;
    }
    details.push(...(await settleUnbound(trx, consent, target, frozenHash(frozen, target.row.id))));
  }
  if (details.length > 0) throw preflightFailed(details);
}
