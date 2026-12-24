export const DRAFT_ROLES: ReadonlySet<string> = new Set([
  'owner',
  'admin',
  'editor',
  'contributor',
]);
export const CANCEL_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);
export const SCHEDULE_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);
const EDITABLE_STATES: ReadonlySet<string> = new Set(['draft', 'canceled', 'scheduled']);
const GOING_OUT: ReadonlySet<string> = new Set(['publishing', 'retry_wait', 'verifying']);
const CANCELED_ON_DELETE: ReadonlySet<string> = new Set([
  'scheduled',
  'awaiting_manual',
  'blocked',
  'failed',
]);

interface DeletableDestination {
  readonly state: string;
  readonly publishedAt: string | null;
}

// The server refuses to delete these until they finish or their rest is canceled.
function stillGoingOut({ state, publishedAt }: DeletableDestination): boolean {
  return GOING_OUT.has(state) || (state === 'scheduled' && publishedAt !== null);
}

export function canDuplicate(role: string): boolean {
  return DRAFT_ROLES.has(role);
}

export function canImport(role: string): boolean {
  return SCHEDULE_ROLES.has(role);
}

export function canDelete(role: string, destinations: readonly DeletableDestination[]) {
  if (!DRAFT_ROLES.has(role) || destinations.some(stillGoingOut)) return false;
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

interface EditableDestination {
  readonly state: string;
  readonly remoteUrl: string | null;
  readonly publishedAt: string | null;
}

interface Editable {
  readonly destinations: readonly EditableDestination[];
}

export function canceledLive({ destinations }: Editable): boolean {
  return destinations.some(
    (d) => d.state === 'canceled' && (d.remoteUrl !== null || d.publishedAt !== null),
  );
}

export function editableBy(role: string, post: Editable): boolean {
  const { destinations } = post;
  if (destinations.length === 0 || canceledLive(post)) return false;
  const fixed = (d: EditableDestination) => !EDITABLE_STATES.has(d.state) || d.publishedAt != null;
  if (destinations.some(fixed)) return false;
  const scheduled = destinations.some((d) => d.state === 'scheduled');
  return (scheduled ? SCHEDULE_ROLES : DRAFT_ROLES).has(role);
}
