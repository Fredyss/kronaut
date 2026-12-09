export type Git = (...args: string[]) => { ok: boolean; out: string };

export interface Io {
  git: Git;
  readFile: (path: string) => string | null;
}

const ADR_FILE = /^docs\/adr\/\d{4}-[^/]+\.md$/;
const STATUS_LINE = /^- \*\*Status:\*\*(.*)$/m;
const SUPERSEDED = /^Superseded by .*ADR-\d{4}/;

function statusOf(text: string): string | null {
  const match = STATUS_LINE.exec(text);
  return match === null ? null : (match[1] ?? '').trim();
}

function withoutStatus(text: string): string {
  return text.replace(STATUS_LINE, '').trimEnd();
}

export function editProblem(path: string, before: string, after: string | null): string | null {
  if (statusOf(before)?.startsWith('Proposed')) return null;
  if (after === null)
    return `${path} is an accepted ADR and is gone (deleted or renamed). Restore it; a change of mind is a new ADR that supersedes it.`;
  if (withoutStatus(before) === withoutStatus(after)) {
    const status = statusOf(after) ?? '';
    if (status === statusOf(before) || SUPERSEDED.test(status)) return null;
  }
  return `${path} is an accepted ADR and was edited. Revert it and add a new ADR that supersedes it; the old one may change only its status line, to "Superseded by ADR-NNNN".`;
}

export function adrProblems(ref: string, io: Io): string[] {
  const base = io.git('merge-base', ref, 'HEAD');
  if (!base.ok)
    return [`git found no common commit with ${ref}, so accepted ADRs were not checked.`];
  const diff = io.git('diff', '--name-status', '--no-renames', base.out, '--', 'docs/adr');
  if (!diff.ok) return ['git could not list the ADR changes, so accepted ADRs were not checked.'];
  return diff.out
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([change, path = '']) => change !== 'A' && ADR_FILE.test(path))
    .flatMap(([change, path = '']) => {
      const before = io.git('show', `${base.out}:${path}`);
      if (!before.ok) return [`git could not read ${path} on ${ref}, so it was not checked.`];
      const problem = editProblem(path, before.out, change === 'D' ? null : io.readFile(path));
      return problem === null ? [] : [problem];
    });
}
