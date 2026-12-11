import { GRANTABLE_SCOPES, type GrantableScope, type Role, roleAllows } from '@kronaut/core';

export const ALWAYS_GRANTED: GrantableScope = 'posts:read';
const SAFE: ReadonlySet<string> = new Set<GrantableScope>(['posts:draft', 'posts:submit']);

export function offeredScopes(role: Role): GrantableScope[] {
  return GRANTABLE_SCOPES.filter((scope) => roleAllows(role, scope));
}

function requestedScopes(scope: string | undefined): ReadonlySet<string> | null {
  const asked = (scope ?? '').split(' ').filter((part) => part !== '');
  return asked.length === 0 ? null : new Set(asked);
}

// A client that asks for everything still starts at the safe set; the person checks anything more (ADR-0088).
export function checkedScopes(
  offered: readonly GrantableScope[],
  scope: string | undefined,
): GrantableScope[] {
  const asked = requestedScopes(scope);
  return offered.filter(
    (item) => item === ALWAYS_GRANTED || (SAFE.has(item) && (asked === null || asked.has(item))),
  );
}
