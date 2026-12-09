import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { headPush, needsDbTests, type PushedRef, parseRefs } from './push-plan.ts';

function say(text: string): void {
  process.stderr.write(`pre-push: ${text}\n`);
}

function git(...args: string[]): { ok: boolean; out: string } {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: result.status === 0, out: result.stdout.trim() };
}

function passes(command: string, args: string[]): boolean {
  return spawnSync(command, args, { stdio: ['ignore', 2, 2] }).status === 0;
}

function changedFiles(push: PushedRef): string[] {
  const known =
    push.remoteSha === null ? null : git('diff', '--name-only', push.remoteSha, push.localSha);
  const diff = known?.ok
    ? known
    : git(
        'diff',
        '--name-only',
        git('merge-base', 'origin/main', push.localSha).out,
        push.localSha,
      );
  return diff.out.split('\n').filter(Boolean);
}

function refuse(reason: string): never {
  say(reason);
  process.exit(1);
}

const push = headPush(parseRefs(readFileSync(0, 'utf8')), git('rev-parse', 'HEAD').out);
if (push === undefined) {
  say('the checked-out commit is not being pushed; nothing to check here.');
  process.exit(0);
}
if (git('status', '--porcelain', '--untracked-files=no').out !== '') {
  refuse('the gate reads the working tree, which differs from the commit. Commit or stash first.');
}
if (!passes('pnpm', ['gate'])) {
  refuse('`pnpm gate` failed, so nothing was pushed. Fix what it reports and push again.');
}
if (needsDbTests(changedFiles(push))) {
  if (!passes('docker', ['info', '--format', '{{.ID}}'])) {
    say(
      'this push changes SQL or a db test, and Docker is not reachable: `pnpm test:db` did NOT run.',
    );
  } else if (!passes('pnpm', ['test:db'])) {
    refuse('`pnpm test:db` failed, so nothing was pushed.');
  }
}
