export const MAX_REQUEST_TIMEOUT_MS = 600_000;

export function requestTimeout(policyMs: number, requestedMs: number | undefined): number {
  if (requestedMs === undefined || !(requestedMs > policyMs)) return policyMs;
  return Math.min(requestedMs, Math.max(MAX_REQUEST_TIMEOUT_MS, policyMs));
}
