import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { forkRisks, workflows } from './workflows.ts';

const ROOT = join(import.meta.dirname, '..', '..');

function workflow(on: string, job: string, permissions = 'permissions: {}'): string {
  return `name: x\n\non:\n  ${on}:\n\n${permissions}\n\njobs:\n  a:\n${job}\n`;
}

describe('fork_pr_no_secrets (CI-01)', () => {
  it('gives a pull request from a fork no secret, write token or privileged trigger', () => {
    const sources = workflows(ROOT);
    expect(sources.has('ci.yml')).toBe(true);
    expect(forkRisks(sources)).toEqual([]);
  });

  it.each([
    ['pull_request_target', '    runs-on: x', 'runs with secrets on an outside event'],
    ['workflow_run', '    runs-on: x', 'runs with secrets on an outside event'],
    ['issue_comment', '    runs-on: x', 'runs with secrets on an outside event'],
    ['pull_request', `    env: { T: "\${{ secrets.TOKEN }}" }`, 'reads a secret'],
    ['pull_request', `    env: { T: "\${{ secrets['TOKEN'] }}" }`, 'reads a secret'],
    ['pull_request', '    secrets: inherit', 'reads a secret'],
    ['pull_request', '    permissions:\n      contents: write', 'grants a write permission'],
    [
      'pull_request',
      '    permissions: { contents: read, packages: write }',
      'grants a write permission',
    ],
    ['pull_request', `    env: { T: "\${{ toJSON(secrets) }}" }`, 'reads a secret'],
    ['pull_request', '    permissions: write-all', 'grants a write permission'],
    ['pull_request', '    environment: release', 'uses an environment'],
    ['pull_request', '    runs-on: [self-hosted]', 'runs on its own runner'],
  ])('refuses %s with %j', (on, job, risk) => {
    expect(forkRisks(new Map([['a.yml', workflow(on, job)]]))).toEqual([`a.yml ${risk}`]);
  });

  it('refuses a workflow that keeps the default token permissions', () => {
    const source = workflow('push', '    runs-on: x', '');
    expect(forkRisks(new Map([['a.yml', source]]))).toEqual([
      'a.yml leaves the default permissions open',
    ]);
  });

  it('allows a secret where no pull request can start the workflow, and reads no comment', () => {
    const secret = `    env: { T: "\${{ secrets.TOKEN }}" }`;
    const sources = new Map([
      ['a.yml', workflow('push', secret)],
      ['b.yml', workflow('pull_request', '    runs-on: x # never secrets.TOKEN')],
      ['c.yml', workflow('pull_request', '    name: Scan for secrets\n    run: ./init-secrets.sh')],
    ]);
    expect(forkRisks(sources)).toEqual([]);
  });
});
