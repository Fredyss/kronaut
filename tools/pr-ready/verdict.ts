const ROUTINE_MARKER = '<!-- kronaut-review-routine -->';

export const readCommitTag = (sha: string): string => `<!-- kronaut-reviewed-sha=${sha} -->`;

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
const READ_COMMIT = /<!-- kronaut-reviewed-sha=([0-9a-f]{40}) -->/;

// Anyone can post a review carrying the marker on this public repo, so only the owner's account counts.
// Builder sessions post as that account too: this keeps out strangers, not agents. ADR-0071's
// kronaut/review status is the real boundary once the reviewer App exists.
function routineBodyAtHead(state: PrState, routineAuthor: string): string | null {
  const atHead = state.reviews.filter(
    (review) =>
      review.author?.toLowerCase() === routineAuthor.toLowerCase() &&
      review.commit === state.head &&
      review.body.includes(ROUTINE_MARKER),
  );
  return atHead.at(-1)?.body ?? null;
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
  const body = routineBodyAtHead(state, routineAuthor);
  if (body === null) return [`The review routine has not reviewed ${short} yet.`];
  // GitHub files a review under the head at the moment it is posted, so a push during a routine run
  // would inherit the verdict on the commit before it; a tag of its own names the commit the routine read.
  // ADR-0081's marker stays exact, because routine runs find each other by it.
  const read = READ_COMMIT.exec(body)?.[1];
  if (read === undefined) {
    return [
      `The routine's latest review at ${short} does not name the commit it read: it needs \`${readCommitTag('<full sha>')}\`.`,
    ];
  }
  if (read !== state.head) {
    return [
      `The routine's latest review at ${short} read ${read.slice(0, 8)}; wait for its review of ${short}.`,
    ];
  }
  const verdict = VERDICT.exec(body)?.[1]?.trim() ?? 'no verdict line';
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
