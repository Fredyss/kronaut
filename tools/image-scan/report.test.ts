import { describe, expect, it } from 'vitest';
import { addedFindings, describeFinding, type Finding, parseReport } from './report.ts';

const LIBC = {
  VulnerabilityID: 'CVE-2026-136270',
  PkgID: 'libc6@2.41-12+deb13u5',
  PkgName: 'libc6',
  InstalledVersion: '2.41-12+deb13u5',
  FixedVersion: '2.41-12+deb13u6',
  Status: 'fixed',
  Severity: 'HIGH',
};
const TARGET = 'gcr.io/distroless/nodejs24-debian13:nonroot (debian 13.8)';

const os = (vulnerabilities?: unknown[], target = TARGET) => ({
  Target: target,
  Class: 'os-pkgs',
  Type: 'debian',
  ...(vulnerabilities === undefined ? {} : { Vulnerabilities: vulnerabilities }),
});
const report = (results: unknown, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ SchemaVersion: 2, ArtifactName: 'kronaut:ci', Results: results, ...extra });
const keys = (raw: string) => parseReport(raw)?.map((item) => item.key);

const finding = (id: string, installed = '1.0'): Finding => ({
  key: `os-pkgs|debian|${id}|pkg`,
  id,
  pkg: 'pkg',
  installed,
  fixed: '2.0',
  severity: 'HIGH',
});
const X = finding('CVE-X');
const Y = finding('CVE-Y');
const Z = finding('CVE-Z');
const W = finding('CVE-W');

describe('parseReport', () => {
  it('reads a probed one-finding report', () => {
    expect(parseReport(report([os([LIBC])]))).toEqual([
      {
        key: 'os-pkgs|debian|CVE-2026-136270|libc6',
        id: 'CVE-2026-136270',
        pkg: 'libc6',
        installed: '2.41-12+deb13u5',
        fixed: '2.41-12+deb13u6',
        severity: 'HIGH',
      },
    ]);
  });

  it('reads a probed clean report, which has no Vulnerabilities key, as no findings', () => {
    expect(parseReport(report([os()]))).toEqual([]);
  });

  it('flattens the findings of every result', () => {
    const node = { Target: 'app', Class: 'lang-pkgs', Type: 'node-pkg', Vulnerabilities: [LIBC] };
    expect(keys(report([os([LIBC]), node]))).toEqual([
      'os-pkgs|debian|CVE-2026-136270|libc6',
      'lang-pkgs|node-pkg|CVE-2026-136270|libc6',
    ]);
  });

  it('refuses input that is not JSON, or empty', () => {
    expect(parseReport('{"SchemaVersion": 2,')).toBeNull();
    expect(parseReport('')).toBeNull();
    expect(parseReport('  \n')).toBeNull();
  });

  it('refuses a report without results', () => {
    expect(parseReport(JSON.stringify({ SchemaVersion: 2 }))).toBeNull();
    expect(parseReport(report(null))).toBeNull();
    expect(parseReport(report([]))).toBeNull();
    expect(parseReport('[]')).toBeNull();
  });

  it('refuses another schema version', () => {
    expect(parseReport(report([os([LIBC])], { SchemaVersion: 3 }))).toBeNull();
    expect(parseReport(report([os([LIBC])], { SchemaVersion: '2' }))).toBeNull();
  });

  it('refuses a finding without a string id or package name', () => {
    const { VulnerabilityID: _id, ...noId } = LIBC;
    const { PkgName: _pkg, ...noPkg } = LIBC;
    expect(parseReport(report([os([noId])]))).toBeNull();
    expect(parseReport(report([os([noPkg])]))).toBeNull();
    expect(parseReport(report([os([{ ...LIBC, PkgName: 7 }])]))).toBeNull();
    expect(parseReport(report([os(['CVE-2026-136270'])]))).toBeNull();
  });

  it('refuses a result without a string Class or Type', () => {
    expect(parseReport(report([{ ...os([LIBC]), Class: undefined }]))).toBeNull();
    expect(parseReport(report([{ ...os([LIBC]), Type: 1 }]))).toBeNull();
  });

  it('refuses a result that is not an object or Vulnerabilities that is not a list', () => {
    expect(parseReport(report(['os-pkgs']))).toBeNull();
    expect(parseReport(report([{ ...os(), Vulnerabilities: {} }]))).toBeNull();
  });

  it('keys a finding without the target or artifact name, which embed the image tag', () => {
    const head = report([os([LIBC], 'kronaut:ci (debian 13.8)')], { ArtifactName: 'kronaut:ci' });
    const base = report([os([LIBC], 'kronaut:base (debian 13.8)')], {
      ArtifactName: 'kronaut:base',
    });
    expect(keys(head)).toEqual(keys(base));
  });

  it('keys an OS package and a language package of the same id and name apart', () => {
    const node = { Target: 'app', Class: 'lang-pkgs', Type: 'node-pkg', Vulnerabilities: [LIBC] };
    const found = keys(report([os([LIBC]), node])) ?? [];
    expect(found).toHaveLength(2);
    expect(found[0]).not.toBe(found[1]);
  });

  it('returns a finding listed twice under one key once', () => {
    const copy = { ...LIBC, InstalledVersion: '2.41-12+deb13u4' };
    expect(parseReport(report([os([LIBC, copy])]))).toHaveLength(1);
  });
});

describe('addedFindings', () => {
  it('finds nothing added when the head has what the base has (case A)', () => {
    expect(addedFindings([X], [X])).toEqual([]);
  });

  it('returns a finding the base lacks (cases B and I)', () => {
    expect(addedFindings([], [Y])).toEqual([Y]);
  });

  it('returns only the new finding next to an inherited one (case C)', () => {
    expect(addedFindings([X], [X, Z])).toEqual([Z]);
  });

  it('finds nothing added when the head is clean or has fewer (cases D and N)', () => {
    expect(addedFindings([X], [])).toEqual([]);
    expect(addedFindings([X, W], [X])).toEqual([]);
  });

  it('treats the same id and package at another version as inherited (case E)', () => {
    expect(addedFindings([X], [finding('CVE-X', '1.1')])).toEqual([]);
  });
});

describe('describeFinding', () => {
  it('names id, package, installed and fixed version and severity', () => {
    expect(describeFinding(X)).toBe('CVE-X pkg 1.0 (fixed in 2.0) HIGH');
    expect(describeFinding({ ...X, fixed: '' })).toBe('CVE-X pkg 1.0 (fixed in n/a) HIGH');
  });
});
