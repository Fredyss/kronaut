import { detailCodes, errorCode } from '../../base/api/errors.ts';

export type PostRefusal =
  | 'in_past'
  | 'outside_approved_schedule'
  | 'duplicate_risk'
  | 'approval_required'
  | 'version_conflict'
  | 'conflict'
  | 'invalid'
  | 'other';

const CODES: ReadonlySet<string> = new Set(['approval_required', 'version_conflict', 'conflict']);

export function postRefusal(error: unknown): PostRefusal {
  const details = detailCodes(error);
  if (details.includes('outside_approved_schedule')) return 'outside_approved_schedule';
  if (details.includes('in_past')) return 'in_past';
  if (details.includes('duplicate_risk')) return 'duplicate_risk';
  const code = errorCode(error);
  if (CODES.has(code)) return code as PostRefusal;
  return details.length > 0 ? 'invalid' : 'other';
}

export function needsApproval(error: unknown): boolean {
  const refusal = postRefusal(error);
  return refusal === 'approval_required' || refusal === 'outside_approved_schedule';
}
