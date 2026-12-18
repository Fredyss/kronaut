import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import type { Git } from '../git-hooks/push-plan.ts';
import type { Marks } from './gate-mark.ts';

export const git: Git = (...args) => {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
};

function gitDir(which: '--git-dir' | '--git-common-dir'): string {
  const dir = git('rev-parse', which);
  if (!dir.ok || dir.out === '') throw new Error(`gate-mark: git rev-parse ${which} failed`);
  return resolve(dir.out);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function pruneOldRuns(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    const stat = statSync(file, { throwIfNoEntry: false });
    if (stat !== undefined && Date.now() - stat.mtimeMs > DAY_MS) rmSync(file, { force: true });
  }
}

// Passes live in the common git dir, which every worktree shares; a run's start is per worktree.
export function fileMarks(): Marks {
  const passed = join(gitDir('--git-common-dir'), 'kronaut', 'gate-passed');
  const runs = join(gitDir('--git-dir'), 'kronaut-gate-runs');
  const runFile = (run: string) => join(runs, run);
  return {
    has: (sha) => existsSync(join(passed, sha)),
    add: (sha) => {
      mkdirSync(passed, { recursive: true });
      writeFileSync(join(passed, sha), `${new Date().toISOString()}\n`);
    },
    begin: (run, sha) => {
      pruneOldRuns(runs);
      mkdirSync(runs, { recursive: true });
      writeFileSync(runFile(run), sha ?? '');
    },
    begun: (run) =>
      existsSync(runFile(run)) ? readFileSync(runFile(run), 'utf8').trim() || null : null,
    end: (run) => rmSync(runFile(run), { force: true }),
  };
}
