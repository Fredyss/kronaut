export const DRAFT_ROLES: ReadonlySet<string> = new Set([
  'owner',
  'admin',
  'editor',
  'contributor',
]);
export const CANCEL_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);
export const SCHEDULE_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);
const CANCELED_ON_DELETE: ReadonlySet<string> = new Set([
  'scheduled',
  'awaiting_manual',
  'blocked',
  'failed',
]);

export function canDuplicate(role: string): boolean {
  return DRAFT_ROLES.has(role);
}

export function canImport(role: string): boolean {
  return SCHEDULE_ROLES.has(role);
}

export function canDelete(role: string, destinations: readonly { readonly state: string }[]) {
  if (!DRAFT_ROLES.has(role)) return false;
  return CANCEL_ROLES.has(role) || !destinations.some((d) => CANCELED_ON_DELETE.has(d.state));
}

const REVIEW_LINK_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);

export function canShareForReview(role: string): boolean {
  return REVIEW_LINK_ROLES.has(role);
}

const COMMENT_ROLES: ReadonlySet<string> = new Set([
  'owner',
  'admin',
  'editor',
  'contributor',
  'client',
]);

export function canComment(role: string): boolean {
  return COMMENT_ROLES.has(role);
}
