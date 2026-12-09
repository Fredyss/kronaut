export type Git = (...args: string[]) => { ok: boolean; out: string };

export interface Io {
  git: Git;
  readFile: (path: string) => string | null;
  adrExists: (number: string) => boolean;
}

const ADR_FILE = /^docs\/adr\/(\d{4})-[^/]+\.md$/;
const STATUS_LINE = /^- \*\*Status:\*\*(.*)$/m;
const SUPERSEDED = /^Superseded by (?:ADR-(\d{4})|\[ADR-(\d{4})\]\(\2-[^/)]+\.md\))$/;

function statusOf(text: string): string | null {
  const match = STATUS_LINE.exec(text);
  return match === null ? null : (match[1] ?? '').trim();
}

function withoutStatus(text: string): string {
  return text.replace(STATUS_LINE, '').trimEnd();
}

function supersededBy(status: string): string | null {
  const match = SUPERSEDED.exec(status);
  return match === null ? null : (match[1] ?? match[2] ?? null);
}

export function editProblem(
  path: string,
  before: string,
  after: string | null,
  adrExists: (number: string) => boolean,
): string | null {
  if (statusOf(before)?.startsWith('Proposed')) return null;
  if (after === null)
    return `${path} is an accepted ADR and is gone (deleted, renamed or no longer a plain file). Restore it; a change of mind is a new ADR that supersedes it.`;
  if (withoutStatus(before) === withoutStatus(after)) {
    const status = statusOf(after) ?? '';
    if (status === statusOf(before)) return null;
    const target = supersededBy(status);
    if (target !== null && target !== ADR_FILE.exec(path)?.[1] && adrExists(target)) return null;
  }
  return `${path} is an accepted ADR and was edited. Revert it and add a new ADR that supersedes it; the old one may change only its status line, to "Superseded by ADR-NNNN" naming that ADR.`;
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
      const after = change === 'M' ? io.readFile(path) : null;
      const problem = editProblem(path, before.out, after, io.adrExists);
      return problem === null ? [] : [problem];
    });
}
