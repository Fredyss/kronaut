import { addedFindings, describeFinding, type Finding, parseReport } from './report.ts';

export type Mode = 'pr' | 'all';
export type Source = 'head' | 'base';

export interface Step {
  ok: boolean;
  out: string;
}

export interface Io {
  downloadDb: () => boolean;
  pause: (seconds: number) => void;
  build: (source: Source) => Step;
  scan: (source: Source) => Step;
  isMergeCommit: () => boolean;
  checkoutBase: () => boolean;
}

export interface Outcome {
  problems: string[];
  notes: string[];
}

const DB_TRIES = 3;

function downloadDb(io: Io): boolean {
  for (let attempt = 1; attempt <= DB_TRIES; attempt++) {
    if (io.downloadDb()) return true;
    if (attempt < DB_TRIES) io.pause(attempt * 20);
  }
  return false;
}

function scanned(io: Io, source: Source): Finding[] | string {
  const scan = io.scan(source);
  const findings = scan.ok ? parseReport(scan.out) : null;
  return (
    findings ?? `Trivy gave no usable report for the ${source} image, so the image was not checked.`
  );
}

function headFindings(io: Io): Finding[] | string {
  if (!downloadDb(io))
    return `The Trivy database did not download in ${DB_TRIES} tries, so the image was not checked.`;
  if (!io.build('head').ok) return 'The image did not build, so it was not checked.';
  return scanned(io, 'head');
}

function baseFindings(io: Io, notes: string[]): Finding[] | string {
  if (!io.isMergeCommit())
    return 'HEAD is not a merge commit, so its base is unknown and the image was not checked.';
  if (!io.checkoutBase())
    return 'git could not check out the base (HEAD^1), so the image was not checked.';
  const first = io.build('base');
  const built = first.ok ? first : io.build('base');
  if (built.ok) return scanned(io, 'base');
  notes.push(
    `The base image did not build twice, so every finding counts as added. Last build lines:\n${built.out}`,
  );
  return [];
}

export function imageProblems(mode: Mode, io: Io): Outcome {
  const head = headFindings(io);
  if (typeof head === 'string') return { problems: [head], notes: [] };
  if (mode === 'all')
    return { problems: head.map((item) => `Finding: ${describeFinding(item)}`), notes: [] };
  if (head.length === 0) return { problems: [], notes: ['The image has no findings.'] };
  const notes: string[] = [];
  const base = baseFindings(io, notes);
  if (typeof base === 'string') return { problems: [base], notes };
  const added = addedFindings(base, head);
  notes.push(`Findings the base image already has: ${head.length - added.length}.`);
  return { problems: added.map((item) => `Added by this change: ${describeFinding(item)}`), notes };
}
