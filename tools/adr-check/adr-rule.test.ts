import { describe, expect, it } from 'vitest';
import { adrProblems, editProblem, type Io } from './adr-rule.ts';

const PATH = 'docs/adr/0042-approval-policy-defaults.md';
const adr = (status: string, body = 'Self-approval is off.') =>
  `# ADR-0042: Approval policy defaults\n\n- **Status:** ${status}\n- **Date:** 2026-10-01\n\n## Decision\n\n${body}\n`;

function io(diff: string, files: Record<string, string>, base: Record<string, string>): Io {
  return {
    git: (...args) => {
      if (args[0] === 'merge-base') return { ok: true, out: 'base' };
      if (args[0] === 'diff') return { ok: true, out: diff };
      const path = (args[1] ?? '').replace('base:', '');
      return path in base ? { ok: true, out: base[path] ?? '' } : { ok: false, out: '' };
    },
    readFile: (path) => files[path] ?? null,
  };
}

describe('editProblem', () => {
  it('refuses a body edit to an accepted ADR', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Accepted', 'Self-approval is on.'))).toMatch(
      /was edited/,
    );
  });

  it('refuses deleting an accepted ADR', () => {
    expect(editProblem(PATH, adr('Accepted'), null)).toMatch(/is gone/);
  });

  it('allows setting the status to superseded', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0090'))).toBeNull();
  });

  it('refuses any other status change', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Accepted; amended by 0090'))).toMatch(
      /was edited/,
    );
  });

  it('refuses a status change that also edits the body', () => {
    expect(
      editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0090', 'Self-approval is on.')),
    ).toMatch(/was edited/);
  });

  it('allows editing a proposed ADR', () => {
    expect(editProblem(PATH, adr('Proposed'), adr('Accepted', 'Self-approval is on.'))).toBeNull();
  });
});

describe('adrProblems', () => {
  it('reads the working tree and ignores new ADRs and the index', () => {
    const diff = `M\t${PATH}\nA\tdocs/adr/0090-new.md\nM\tdocs/adr/README.md`;
    const problems = adrProblems(
      'origin/main',
      io(diff, { [PATH]: adr('Accepted', 'changed') }, { [PATH]: adr('Accepted') }),
    );
    expect(problems).toEqual([expect.stringMatching(/0042.*was edited/)]);
  });

  it('refuses a deleted ADR without reading the working tree', () => {
    const problems = adrProblems('origin/main', io(`D\t${PATH}`, {}, { [PATH]: adr('Accepted') }));
    expect(problems).toEqual([expect.stringMatching(/is gone/)]);
  });

  it('fails when git cannot find the base', () => {
    const failing: Io = { git: () => ({ ok: false, out: '' }), readFile: () => null };
    expect(adrProblems('origin/main', failing)).toEqual([
      expect.stringMatching(/were not checked/),
    ]);
  });
});
