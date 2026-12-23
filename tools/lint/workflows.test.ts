import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { forkRisks, workflows } from './workflows.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const HOSTED = '    runs-on: ubuntu-latest';
const OUTSIDE = 'runs outside the known hosted runners';

function workflow(on: string, job: string, permissions = 'permissions: {}'): string {
  return `name: x\n\non:\n  ${on}:\n\n${permissions}\n\njobs:\n  a:\n${job}\n`;
}

function risksOf(source: string): string[] {
  return forkRisks(new Map([['a.yml', source]]));
}

describe('fork_pr_no_secrets (CI-01)', () => {
  it('gives a pull request from a fork no secret, write token or unreviewed trigger', () => {
    const sources = workflows(ROOT);
    expect(sources.has('ci.yml')).toBe(true);
    expect(forkRisks(sources)).toEqual([]);
  });

  it.each(['pull_request_target', 'workflow_run', 'issue_comment', 'fork', 'watch', 'gollum'])(
    'refuses the event %s',
    (on) => {
      const risk = `a.yml runs on the unreviewed event ${on}`;
      expect(risksOf(workflow(on, HOSTED))).toEqual([risk]);
      expect(risksOf(`on: [push, ${on}]\npermissions: {}\n`)).toEqual([risk]);
      expect(risksOf(`on: ${on}\npermissions: {}\n`)).toEqual([risk]);
    },
  );

  it.each([
    [`    env: { T: "\${{ secrets.TOKEN }}" }`, 'reads a secret'],
    [`    env: { T: "\${{ secrets['TOKEN'] }}" }`, 'reads a secret'],
    [`    env: { T: "\${{ toJSON(secrets) }}" }`, 'reads a secret'],
    [`    env: { T: "\${{ format('Bearer {0}', secrets.TOKEN) }}" }`, 'reads a secret'],
    [`    env: { T: "\${{ format('{{{0}}}', secrets.TOKEN) }}" }`, 'reads a secret'],
    [`    steps:\n      - run: |\n          echo "x # \${{ secrets.TOKEN }}"`, 'reads a secret'],
    ['    secrets: inherit', 'passes secrets on'],
    ['    permissions:\n      contents: write', 'grants a write permission'],
    [`    permissions:\n      'contents': write`, 'grants a write permission'],
    ['    permissions: { contents: read, packages: write }', 'grants a write permission'],
    ['    permissions: write-all', 'grants a write permission'],
    ['    environment: release', 'uses an environment'],
  ])('refuses a pull request job with %j', (job, risk) => {
    expect(risksOf(workflow('pull_request', `${HOSTED}\n${job}`))).toEqual([`a.yml ${risk}`]);
  });

  it.each([
    '    runs-on: [self-hosted]',
    '    runs-on: my-runner',
    '    runs-on:\n      group: big',
    `    runs-on: \${{ matrix.os }}`,
    '    uses: someone/else/.github/workflows/x.yml@v1',
  ])('refuses a pull request job that runs on %j', (job) => {
    expect(risksOf(workflow('pull_request', job))).toEqual([`a.yml ${OUTSIDE}`]);
  });

  it('holds a workflow that others call to the same rules', () => {
    const job = '    runs-on: self-hosted\n    environment: release';
    expect(risksOf(workflow('workflow_call', job))).toEqual([
      'a.yml uses an environment',
      `a.yml ${OUTSIDE}`,
    ]);
  });

  it.each(['', 'permissions:', 'permissions: read-all'])(
    'refuses open default permissions written as %j',
    (permissions) => {
      expect(risksOf(workflow('push', HOSTED, permissions))).toEqual([
        'a.yml leaves the default permissions open',
      ]);
    },
  );

  it.each([
    ['push', `${HOSTED}\n    env: { T: "\${{ secrets.TOKEN }}" }`],
    ['pull_request', `${HOSTED} # never \${{ secrets.TOKEN }}`],
    [
      'pull_request',
      `${HOSTED}\n    name: Scan for secrets\n    steps: [{ run: ./init-secrets.sh }]`,
    ],
    ['pull_request', '    uses: ./.github/workflows/b.yml'],
  ])('allows %s with %j', (on, job) => {
    expect(risksOf(workflow(on, job))).toEqual([]);
  });
});
