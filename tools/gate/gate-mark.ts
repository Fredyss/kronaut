import { type Git, treeIsClean } from '../git-hooks/push-plan.ts';

export interface Marks {
  has(sha: string): boolean;
  add(sha: string): void;
}

export function markPassed(git: Git, marks: Marks): string {
  const head = git('rev-parse', 'HEAD');
  if (!head.ok || head.out === '') return 'gate-mark: git could not name HEAD; nothing marked.';
  if (!treeIsClean(git)) {
    return `gate-mark: the tree has changes, so the pass is not recorded for ${head.out.slice(0, 8)}.`;
  }
  marks.add(head.out);
  return `gate-mark: \`pnpm gate\` passed on ${head.out.slice(0, 8)}.`;
}

export function gateProblem(rev: string, git: Git, marks: Marks): string | null {
  const sha = git('rev-parse', '--verify', `${rev}^{commit}`);
  if (!sha.ok || sha.out === '') return `gate:passed: ${rev} names no commit.`;
  if (marks.has(sha.out)) return null;
  return `gate:passed: \`pnpm gate\` has not passed on ${sha.out.slice(0, 8)}. Run it on a clean tree at that commit before the review.`;
}
