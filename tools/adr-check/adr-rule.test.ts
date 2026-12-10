import { describe, expect, it } from 'vitest';
import { adrProblems, editProblem, type Io } from './adr-rule.ts';

const PATH = 'docs/adr/0042-approval-policy-defaults.md';
const adr = (status: string, body = 'Self-approval is off.') =>
  `# ADR-0042: Approval policy defaults\n\n- **Status:** ${status}\n- **Date:** 2026-10-01\n\n## Decision\n\n${body}\n`;
const known = [
  '0001-workspace-is-the-only-isolation-boundary.md',
  '0042-approval-policy-defaults.md',
  '0090-approval-policy-revised.md',
  '0091-not-an-adr.txt',
  '0095-third-revision.md',
  'README.md',
].map((name) => ({ name, isFile: true }));

function io(diff: string, files: Record<string, string>, base: Record<string, string>): Io {
  return {
    git: (...args) => {
      if (args[0] === 'merge-base') return { ok: true, out: 'base' };
      if (args[0] === 'diff') return { ok: true, out: diff };
      const path = (args[1] ?? '').replace('base:', '');
      return path in base ? { ok: true, out: base[path] ?? '' } : { ok: false, out: '' };
    },
    readFile: (path) => files[path] ?? null,
    adrFiles: () => known,
  };
}

describe('editProblem', () => {
  it('refuses a body edit to an accepted ADR', () => {
    expect(
      editProblem(PATH, adr('Accepted'), adr('Accepted', 'Self-approval is on.'), known),
    ).toMatch(/was edited/);
  });

  it('refuses deleting an accepted ADR', () => {
    expect(editProblem(PATH, adr('Accepted'), null, known)).toMatch(/is gone/);
  });

  it('allows setting the status to superseded by an existing ADR', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0090'), known)).toBeNull();
    expect(
      editProblem(
        PATH,
        adr('Accepted'),
        adr('Superseded by [ADR-0090](0090-approval-policy-revised.md)'),
        known,
      ),
    ).toBeNull();
  });

  it('refuses superseding by an ADR that does not exist', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0999'), known)).toMatch(
      /was edited/,
    );
  });

  it('refuses superseding an ADR by itself', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0042'), known)).toMatch(
      /was edited/,
    );
  });

  it('refuses a target that is not an ADR file', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0091'), known)).toMatch(
      /was edited/,
    );
  });

  it('refuses a target that is a symlink or a folder', () => {
    const linked = [{ name: '0099-approval-policy-revised.md', isFile: false }];
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0099'), linked)).toMatch(
      /was edited/,
    );
  });

  it('refuses re-pointing an ADR that is already superseded', () => {
    expect(
      editProblem(PATH, adr('Superseded by ADR-0090'), adr('Superseded by ADR-0095'), known),
    ).toMatch(/was edited/);
  });

  it('refuses an older ADR as the target, so two ADRs cannot supersede each other', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Superseded by ADR-0001'), known)).toMatch(
      /was edited/,
    );
  });

  it('refuses a link whose file is another ADR than its text', () => {
    const status = 'Superseded by [ADR-0090](0001-workspace-is-the-only-isolation-boundary.md)';
    expect(editProblem(PATH, adr('Accepted'), adr(status), known)).toMatch(/was edited/);
  });

  it('refuses free text after the superseded prefix', () => {
    const status = 'Superseded by nothing; self-approval is now on, see ADR-0090';
    expect(editProblem(PATH, adr('Accepted'), adr(status), known)).toMatch(/was edited/);
  });

  it('refuses any other status change', () => {
    expect(editProblem(PATH, adr('Accepted'), adr('Accepted; amended by 0090'), known)).toMatch(
      /was edited/,
    );
  });

  it('refuses a status change that also edits the body', () => {
    expect(
      editProblem(
        PATH,
        adr('Accepted'),
        adr('Superseded by ADR-0090', 'Self-approval is on.'),
        known,
      ),
    ).toMatch(/was edited/);
  });

  it('allows editing a proposed ADR', () => {
    expect(
      editProblem(PATH, adr('Proposed'), adr('Accepted', 'Self-approval is on.'), known),
    ).toBeNull();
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

  it('refuses an ADR turned into a symlink even when its content reads the same', () => {
    const problems = adrProblems(
      'origin/main',
      io(`T\t${PATH}`, { [PATH]: adr('Accepted') }, { [PATH]: adr('Accepted') }),
    );
    expect(problems).toEqual([expect.stringMatching(/is gone/)]);
  });

  it('fails when git cannot find the base', () => {
    const failing: Io = {
      git: () => ({ ok: false, out: '' }),
      readFile: () => null,
      adrFiles: () => known,
    };
    expect(adrProblems('origin/main', failing)).toEqual([
      expect.stringMatching(/were not checked/),
    ]);
  });
});
