import { describe, expect, it } from 'vitest';
import { type Io, imageProblems, type Mode, type Source, type Step } from './run.ts';

const vulnerability = (id: string) => ({
  VulnerabilityID: id,
  PkgName: 'openssl',
  InstalledVersion: '3.0.1',
  FixedVersion: '3.0.2',
  Severity: 'CRITICAL',
});
const scan = (...ids: string[]): Step => ({
  ok: true,
  out: JSON.stringify({
    SchemaVersion: 2,
    Results: [
      {
        Class: 'os-pkgs',
        Type: 'debian',
        ...(ids.length === 0 ? {} : { Vulnerabilities: ids.map(vulnerability) }),
      },
    ],
  }),
});

interface Script {
  db?: boolean[];
  merge?: boolean;
  checkout?: boolean;
  builds?: Partial<Record<Source, boolean[]>>;
  scans?: Partial<Record<Source, Step>>;
}

function fake(script: Script): { io: Io; calls: string[] } {
  const calls: string[] = [];
  const db = [...(script.db ?? [true])];
  const builds = {
    head: [...(script.builds?.head ?? [true])],
    base: [...(script.builds?.base ?? [true])],
  };
  const io: Io = {
    downloadDb: () => {
      calls.push('db');
      return db.shift() ?? false;
    },
    pause: (seconds) => {
      calls.push(`pause ${seconds}`);
    },
    build: (source) => {
      calls.push(`build ${source}`);
      return { ok: builds[source].shift() ?? false, out: `step 9/9 ${source} failed` };
    },
    scan: (source) => {
      calls.push(`scan ${source}`);
      return script.scans?.[source] ?? scan();
    },
    isMergeCommit: () => {
      calls.push('merge');
      return script.merge ?? true;
    },
    checkoutBase: () => {
      calls.push('checkout');
      return script.checkout ?? true;
    },
  };
  return { io, calls };
}

const NOT_CHECKED = /was not checked/;
const MODES: Mode[] = ['pr', 'all'];

describe('imageProblems', () => {
  it('passes a clean head without building the base (cases D and M)', () => {
    const { io, calls } = fake({ scans: { head: scan() } });
    expect(imageProblems('pr', io).problems).toEqual([]);
    expect(calls).toEqual(['db', 'build head', 'scan head']);
  });

  it('passes a head whose findings the base has, and counts them (cases A, G and H)', () => {
    const { io } = fake({ scans: { head: scan('CVE-X'), base: scan('CVE-X') } });
    const outcome = imageProblems('pr', io);
    expect(outcome.problems).toEqual([]);
    expect(outcome.notes).toEqual(['Findings the base image already has: 1.']);
  });

  it('fails on a finding the base lacks (cases B and C)', () => {
    const { io } = fake({ scans: { head: scan('CVE-X', 'CVE-Y'), base: scan('CVE-X') } });
    expect(imageProblems('pr', io).problems).toEqual([
      'Added by this change: CVE-Y openssl 3.0.1 (fixed in 3.0.2) CRITICAL',
    ]);
  });

  it('passes a head with fewer findings than the base (case N)', () => {
    const { io } = fake({ scans: { head: scan('CVE-X'), base: scan('CVE-X', 'CVE-W') } });
    expect(imageProblems('pr', io).problems).toEqual([]);
  });

  it('counts every head finding as added when the base builds fail twice (case I)', () => {
    const { io, calls } = fake({
      builds: { base: [false, false] },
      scans: { head: scan('CVE-X', 'CVE-Y') },
    });
    const outcome = imageProblems('pr', io);
    expect(outcome.problems).toHaveLength(2);
    expect(outcome.notes[0]).toMatch(/did not build twice[\s\S]*step 9\/9 base failed/);
    expect(calls).not.toContain('scan base');
  });

  it('compares normally when the second base build succeeds', () => {
    const { io, calls } = fake({
      builds: { base: [false, true] },
      scans: { head: scan('CVE-X'), base: scan('CVE-X') },
    });
    expect(imageProblems('pr', io).problems).toEqual([]);
    expect(calls.filter((call) => call === 'build base')).toHaveLength(2);
    expect(calls).toContain('scan base');
  });

  it('fails as not checked when HEAD is not a merge commit (case I3)', () => {
    const { io, calls } = fake({ merge: false, scans: { head: scan('CVE-X') } });
    expect(imageProblems('pr', io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
    expect(calls).not.toContain('checkout');
    expect(calls).not.toContain('build base');
  });

  it('fails as not checked when the base worktree cannot be made (case I2)', () => {
    const { io, calls } = fake({ checkout: false, scans: { head: scan('CVE-X') } });
    expect(imageProblems('pr', io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
    expect(calls).not.toContain('build base');
  });

  it('fails as not checked when the base scan fails or is unusable', () => {
    for (const base of [
      { ok: false, out: '' },
      { ok: true, out: '{}' },
    ]) {
      const { io } = fake({ scans: { head: scan('CVE-X'), base } });
      expect(imageProblems('pr', io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
    }
  });

  it('retries the database download and fails after three tries (case J)', () => {
    const { io, calls } = fake({ db: [false, false, false] });
    expect(imageProblems('pr', io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
    expect(calls).toEqual(['db', 'pause 20', 'db', 'pause 40', 'db']);
  });

  it('goes on after a database download that works on the second try', () => {
    const { io, calls } = fake({ db: [false, true] });
    expect(imageProblems('pr', io).problems).toEqual([]);
    expect(calls.slice(0, 4)).toEqual(['db', 'pause 20', 'db', 'build head']);
  });

  it('fails when the head does not build, without scanning (case O)', () => {
    const { io, calls } = fake({ builds: { head: [false] } });
    expect(imageProblems('pr', io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
    expect(calls).not.toContain('scan head');
  });

  it('fails as not checked when the head scan fails, is empty or has no results (case L)', () => {
    const unusable = [
      { ok: false, out: scan().out },
      { ok: true, out: '' },
      { ok: true, out: '{"SchemaVersion":2}' },
    ];
    for (const head of unusable)
      for (const mode of MODES) {
        const { io } = fake({ scans: { head } });
        expect(imageProblems(mode, io).problems).toEqual([expect.stringMatching(NOT_CHECKED)]);
      }
  });

  it('fails on every finding in mode all without building the base (case K)', () => {
    const { io, calls } = fake({ scans: { head: scan('CVE-X') } });
    expect(imageProblems('all', io).problems).toEqual([
      'Finding: CVE-X openssl 3.0.1 (fixed in 3.0.2) CRITICAL',
    ]);
    expect(calls).toEqual(['db', 'build head', 'scan head']);
  });

  it('passes a clean head in mode all (case K)', () => {
    const { io } = fake({ scans: { head: scan() } });
    expect(imageProblems('all', io).problems).toEqual([]);
  });
});
