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
  readonly commit: string | null;
  readonly body: string;
}

export interface PrState {
  readonly draft: boolean;
  readonly head: string;
  readonly mergeable: string;
  readonly checks: readonly Check[];
  readonly threads: readonly Thread[];
  readonly reviews: readonly Review[];
}

const VERDICT = /\*\*Verdict:\*\*\s*([^\n]+)/;

function routineVerdict(state: PrState): string | null {
  const atHead = state.reviews.filter(
    (review) => review.commit === state.head && review.body.includes(ROUTINE_MARKER),
  );
  const last = atHead.at(-1);
  if (last === undefined) return null;
  return VERDICT.exec(last.body)?.[1]?.trim() ?? 'no verdict line';
}

function checkProblems(checks: readonly Check[]): string[] {
  if (checks.length === 0) return ['CI: no checks have reported on the head commit yet.'];
  const waiting = checks.filter((check) => !check.done).map((check) => check.name);
  const failed = checks.filter((check) => check.done && !check.passed).map((check) => check.name);
  return [
    ...(failed.length > 0 ? [`CI failed: ${failed.join(', ')}.`] : []),
    ...(waiting.length > 0 ? [`CI still running: ${waiting.join(', ')}.`] : []),
  ];
}

function mergeProblem(mergeable: string): string[] {
  if (mergeable === 'MERGEABLE') return [];
  if (mergeable === 'CONFLICTING') return ['Conflicts with the base branch.'];
  return ['GitHub has not worked out mergeability yet; run this again in a minute.'];
}

function reviewProblem(state: PrState): string[] {
  const short = state.head.slice(0, 8);
  const verdict = routineVerdict(state);
  if (verdict === null) return [`The review routine has not reviewed ${short} yet.`];
  if (verdict.startsWith('OK')) return [];
  return [
    `The routine's verdict on ${short} is "${verdict}": fix it, or the maintainer accepts it.`,
  ];
}

function threadProblems(threads: readonly Thread[]): string[] {
  const open = threads.filter((thread) => !thread.resolved);
  if (open.length === 0) return [];
  return [
    `${open.length} unresolved review thread(s):`,
    ...open.map((thread) => `  - ${thread.where}: ${thread.title}`),
  ];
}

export function readinessProblems(state: PrState): string[] {
  return [
    ...(state.draft ? ['The PR is a draft.'] : []),
    ...mergeProblem(state.mergeable),
    ...checkProblems(state.checks),
    ...reviewProblem(state),
    ...threadProblems(state.threads),
  ];
}
