import '@tanstack/react-router';

declare module '@tanstack/react-router' {
  interface HistoryState {
    approvals?: { readonly done: readonly string[] };
  }
}

interface NextInput {
  readonly before: readonly string[];
  readonly after: readonly string[];
  readonly current: string;
  readonly done: readonly string[];
}

// A post that needs more approvals keeps waiting after this person's vote, so it is skipped by name, not by state.
export function nextWaiting({ before, after, current, done }: NextInput): string | null {
  const at = before.indexOf(current);
  const turn = [...before.slice(at + 1), ...before.slice(0, Math.max(at, 0)), ...after];
  const left = new Set(after.filter((id) => id !== current && !done.includes(id)));
  return turn.find((id) => left.has(id)) ?? null;
}
