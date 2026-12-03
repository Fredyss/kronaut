export interface Covered {
  readonly standingApprovalId: string;
  readonly accountId: string;
}

export function coveredBy(
  destinations: readonly {
    readonly standingApprovalId: string | null;
    readonly accountId: string;
  }[],
): Covered[] {
  const found = new Map<string, Covered>();
  for (const { standingApprovalId, accountId } of destinations) {
    if (typeof standingApprovalId !== 'string' || found.has(standingApprovalId)) continue;
    found.set(standingApprovalId, { standingApprovalId, accountId });
  }
  return [...found.values()];
}
