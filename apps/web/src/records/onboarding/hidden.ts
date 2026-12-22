export function hiddenKey(workspaceId: string, userId: string): string {
  return `kronaut:onboarding-hidden:${workspaceId}:${userId}`;
}

function foldedKey(workspaceId: string, userId: string): string {
  return `kronaut:onboarding-folded:${workspaceId}:${userId}`;
}

function isSet(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function set(key: string, on: boolean): void {
  try {
    if (on) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {}
}

export function isHidden(workspaceId: string, userId: string): boolean {
  return isSet(hiddenKey(workspaceId, userId));
}

export function hide(workspaceId: string, userId: string): void {
  set(hiddenKey(workspaceId, userId), true);
}

export function isFolded(workspaceId: string, userId: string): boolean {
  return isSet(foldedKey(workspaceId, userId));
}

export function fold(workspaceId: string, userId: string, on: boolean): void {
  set(foldedKey(workspaceId, userId), on);
}
