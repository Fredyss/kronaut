export const ROUTINE_MARKER = '<!-- kronaut-review-routine -->';

export interface Check {
  readonly name: string;
  readonly done: boolean;
  readonly passed: boolean;
}

export interface Thread {
  readonly resolved: boolean;
  readonly where: string;
  readonly title: string;
}

export interface Review {
  readonly author: string | null;
  readonly commit: string | null;
  readonly body: string;
}

export interface Checks {
  readonly commit: string | null;
  readonly rollup: string | null;
  readonly total: number;
  readonly list: readonly Check[];
}

export interface PrState {
  readonly draft: boolean;
  readonly head: string;
  readonly mergeable: string;
  readonly mergeState: string;
  readonly checks: Checks;
  readonly threadTotal: number;
  readonly threads: readonly Thread[];
  readonly reviews: readonly Review[];
}

const VERDICT = /^(?:[-*][ \t]+)?\*\*Verdict:\*\*[ \t]*(.+)$/m;

// The repo is public, so anyone can post a review carrying the marker; only the routine's account counts.
// GitHub logins are case-insensitive, and the remote URL may spell the owner differently.
function routineVerdict(state: PrState, routineAuthor: string): string | null {
  const atHead = state.reviews.filter(
    (review) =>
      review.author?.toLowerCase() === routineAuthor.toLowerCase() &&
      review.commit === state.head &&
      review.body.includes(ROUTINE_MARKER),
  );
  const last = atHead.at(-1);
  if (last === undefined) return null;
  return VERDICT.exec(last.body)?.[1]?.trim() ?? 'no verdict line';
}

function checkProblems(state: PrState): string[] {
  const { commit, rollup, total, list } = state.checks;
  if (commit !== state.head) return ['CI: the checks GitHub returned are not for the head commit.'];
  if (list.length === 0) return ['CI: no checks have reported on the head commit yet.'];
  if (total > list.length)
    return [`CI: ${total} checks, more than this reads; see them on GitHub.`];
  const waiting = list.filter((check) => !check.done).map((check) => check.name);
  const failed = list.filter((check) => check.done && !check.passed).map((check) => check.name);
  const problems = [
    ...(failed.length > 0 ? [`CI failed: ${failed.join(', ')}.`] : []),
    ...(waiting.length > 0 ? [`CI still running: ${waiting.join(', ')}.`] : []),
  ];
  if (problems.length === 0 && rollup !== 'SUCCESS') {
    return [`CI: GitHub rolls the checks up as ${rollup ?? 'nothing'}.`];
  }
  return problems;
}

const MERGE_STATE: Readonly<Record<string, string>> = {
  BLOCKED: 'GitHub blocks the merge: a required check or rule is not met.',
  BEHIND: 'The branch is behind its base; update it.',
  UNSTABLE: 'GitHub reports a failing check.',
};

function mergeProblem(state: PrState): string[] {
  if (state.mergeable === 'CONFLICTING') return ['Conflicts with the base branch.'];
  if (state.mergeable !== 'MERGEABLE' || state.mergeState === 'UNKNOWN') {
    return ['GitHub has not worked out mergeability yet; run this again in a minute.'];
  }
  if (['CLEAN', 'HAS_HOOKS'].includes(state.mergeState)) return [];
  return [MERGE_STATE[state.mergeState] ?? `GitHub's merge state is ${state.mergeState}.`];
}

function reviewProblem(state: PrState, routineAuthor: string): string[] {
  const short = state.head.slice(0, 8);
  const verdict = routineVerdict(state, routineAuthor);
  if (verdict === null) return [`The review routine has not reviewed ${short} yet.`];
  if (verdict.startsWith('OK')) return [];
  return [
    `The routine's verdict on ${short} is "${verdict}": fix it, or the maintainer accepts it.`,
  ];
}

function threadProblems(state: PrState): string[] {
  const open = state.threads.filter((thread) => !thread.resolved);
  const unread = state.threadTotal - state.threads.length;
  return [
    ...(open.length > 0 ? [`${open.length} unresolved review thread(s):`] : []),
    ...open.map((thread) => `  - ${thread.where}: ${thread.title}`),
    ...(unread > 0
      ? [`${unread} more review thread(s) than this reads; check them on GitHub.`]
      : []),
  ];
}

export function readinessProblems(state: PrState, routineAuthor: string): string[] {
  return [
    ...(state.draft ? ['The PR is a draft.'] : mergeProblem(state)),
    ...checkProblems(state),
    ...reviewProblem(state, routineAuthor),
    ...threadProblems(state),
  ];
}
