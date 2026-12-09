import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import {
  changedFiles,
  type Git,
  headPush,
  needsDbTests,
  parseRefs,
  treeIsClean,
} from './push-plan.ts';

function say(text: string): void {
  process.stderr.write(`pre-push: ${text}\n`);
}

const git: Git = (...args) => {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: result.status === 0, out: result.stdout.trim() };
};

function passes(command: string, args: string[]): boolean {
  return spawnSync(command, args, { stdio: ['ignore', 2, 2] }).status === 0;
}

function refuse(reason: string): never {
  say(reason);
  process.exit(1);
}

const head = git('rev-parse', 'HEAD');
if (!head.ok) {
  refuse('git could not name the checked-out commit, so nothing was checked or pushed.');
}
const push = headPush(parseRefs(readFileSync(0, 'utf8')), head.out);
if (push === undefined) {
  say('the checked-out commit is not being pushed; nothing to check here.');
  process.exit(0);
}
if (!treeIsClean(git)) {
  refuse(
    'the gate reads the working tree, and git reports changed or untracked files there, or could not say. Commit, stash or ignore them first.',
  );
}
if (!passes('pnpm', ['gate'])) {
  refuse('`pnpm gate` failed, so nothing was pushed. Fix what it reports and push again.');
}
if (needsDbTests(changedFiles(push, process.argv[2] ?? 'origin', git))) {
  if (!passes('docker', ['info', '--format', '{{.ID}}'])) {
    say(
      'this push changes SQL or a db test, or its range is unknown, and Docker is not reachable: `pnpm test:db` did NOT run.',
    );
  } else if (!passes('pnpm', ['test:db'])) {
    refuse('`pnpm test:db` failed, so nothing was pushed.');
  }
}
