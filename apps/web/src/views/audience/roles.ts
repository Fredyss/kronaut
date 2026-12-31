export const AUDIENCE_ROLES: ReadonlySet<string> = new Set([
  'owner',
  'admin',
  'editor',
  'contributor',
  'viewer',
]);

const DONE_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor', 'contributor']);
const REMOVE_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);

export interface Rights {
  readonly done: boolean;
  readonly remove: boolean;
}

export function rightsOf(role: string): Rights {
  return { done: DONE_ROLES.has(role), remove: REMOVE_ROLES.has(role) };
}
