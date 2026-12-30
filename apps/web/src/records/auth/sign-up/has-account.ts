const KEY = 'kronaut:has-account';

export function hasAccountHere(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberAccountHere(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {}
}
