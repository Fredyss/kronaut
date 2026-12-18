import { type Git, treeIsClean } from '../git-hooks/push-plan.ts';

export interface Marks {
  has(sha: string): boolean;
  add(sha: string): void;
  begin(sha: string | null): void;
  begun(): string | null;
}

function cleanHead(git: Git): string | null {
  const head = git('rev-parse', 'HEAD');
  if (!head.ok || head.out === '' || !treeIsClean(git)) return null;
  return head.out;
}

export function gateStarted(git: Git, marks: Marks): void {
  marks.begin(cleanHead(git));
}

// The gate runs for minutes; a pass counts only if HEAD and a clean tree held from start to end,
// so a commit, checkout or stash during the run can't be credited with a pass it never got.
export function markPassed(git: Git, marks: Marks): string {
  const atStart = marks.begun();
  marks.begin(null);
  const atEnd = cleanHead(git);
  if (atStart === null || atEnd !== atStart) {
    return 'gate-mark: the tree had changes or HEAD moved during the gate, so no pass is recorded.';
  }
  marks.add(atEnd);
  return `gate-mark: \`pnpm gate\` passed on ${atEnd.slice(0, 8)}.`;
}

export function gateProblem(rev: string, git: Git, marks: Marks): string | null {
  const sha = git('rev-parse', '--verify', `${rev}^{commit}`);
  if (!sha.ok || sha.out === '') return `gate:passed: ${rev} names no commit.`;
  if (marks.has(sha.out)) return null;
  return `gate:passed: \`pnpm gate\` has not passed on ${sha.out.slice(0, 8)}. Run it on a clean tree at that commit before the review.`;
}
