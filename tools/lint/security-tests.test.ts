import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogueIds, namedIds, testSources, uncovered } from './security-tests.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('the security test catalogue', () => {
  const catalogue = readFileSync(join(ROOT, 'docs/reference/security-tests.md'), 'utf8');
  const ids = catalogueIds(catalogue);

  it('is read whole, each id once', () => {
    const written = catalogue.match(/`[A-Z]+-\d{2} /g) ?? [];
    expect(ids).toHaveLength(written.length);
    expect(ids.length).toBeGreaterThan(40);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a test that names each id, or an issue that the id waits for', () => {
    expect(uncovered(ids, testSources(ROOT))).toEqual({
      missing: [],
      doneWaiting: [],
      unknown: [],
    });
  });
});

describe('the catalogue rules', () => {
  it('reads nested ids and an id on its own section line', () => {
    const markdown = [
      '- **Tenancy:**',
      '  - `TEN-01 idor_generated` (see `XX-99` and ADR-0056)',
      '- **CI:** `CI-01 fork_pr_no_secrets`',
    ].join('\n');
    expect(catalogueIds(markdown)).toEqual(['TEN-01', 'CI-01']);
  });

  it.each([
    ["it('refuses it (AA-01)', () => {});", ['AA-01']],
    ["  describe('AA-01: scope', () => {});", ['AA-01']],
    ['it("another\'s post (AA-01)", () => {});', ['AA-01']],
    ["it.each(ROUTES)('$id answers 401 (AA-01)', f);", ['AA-01']],
    ["it.each([\n  ['a', 1],\n] as const)('%s (AA-01)', f);", ['AA-01']],
    ["describe.skipIf(!hasFfmpeg)('AA-01', f);", ['AA-01']],
    ["it('covers AA-01 and BB-02', f);", ['AA-01', 'BB-02']],
    ["it.skip('AA-01', f);", []],
    ["it.todo('AA-01');", []],
    ['// AA-01 is covered elsewhere', []],
    ["it('refuses it', () => { call('AA-01'); });", []],
    ["const note = 'AA-01';", []],
    ["// it('AA-01', f);", []],
    ["/*\nit('AA-01', f);\n*/\nit('BB-02', f);", ['BB-02']],
    ["const glob = 'src/**/*.ts';\nit('AA-01', f);\nconst other = '*/';", ['AA-01']],
  ])('reads the ids in the title of %j', (source, expected) => {
    expect(namedIds('a.test.ts', source)).toEqual(expected);
  });

  it('reads the labels of SQL checks, not their comments', () => {
    const sql = [
      '-- AA-01: a comment',
      "-- SELECT pg_temp.must('EE-05 commented out', true);",
      "/* SELECT pg_temp.must('FF-06 commented out', true); */",
      "SELECT pg_temp.must('BB-02 a member''s row', true);",
      "SELECT pg_temp.must_fail('CC-03 refused',",
      "  $$SELECT 'DD-04'$$, '42501');",
    ].join('\n');
    expect(namedIds('packages/db/test/a.sql', sql)).toEqual(['BB-02', 'CC-03']);
  });

  it('reports an id without a test, a waiting id that got one, and a waiting id nobody lists', () => {
    const sources = new Map([['a.test.ts', "it('AA-01', f);\nit('BB-02', f);\n"]]);
    const waiting = new Map([
      ['BB-02', 'issue'],
      ['CC-03', 'issue'],
      ['EE-05', 'issue'],
    ]);
    expect(uncovered(['AA-01', 'BB-02', 'CC-03', 'DD-04'], sources, waiting)).toEqual({
      missing: ['DD-04'],
      doneWaiting: ['BB-02'],
      unknown: ['EE-05'],
    });
  });
});
