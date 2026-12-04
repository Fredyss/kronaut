export function hiddenKey(workspaceId: string, userId: string): string {
  return `kronaut:onboarding-hidden:${workspaceId}:${userId}`;
}

export function isHidden(workspaceId: string, userId: string): boolean {
  try {
    return localStorage.getItem(hiddenKey(workspaceId, userId)) === '1';
  } catch {
    return false;
  }
}

export function hide(workspaceId: string, userId: string): void {
  try {
    localStorage.setItem(hiddenKey(workspaceId, userId), '1');
  } catch {}
}
