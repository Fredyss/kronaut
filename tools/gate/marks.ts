import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Passes live in the common git dir, which every worktree shares; the start of a run is per worktree.
export function fileMarks(): Marks {
  const passed = join(gitDir('--git-common-dir'), 'kronaut', 'gate-passed');
  const start = join(gitDir('--git-dir'), 'kronaut-gate-start');
  return {
    has: (sha) => existsSync(join(passed, sha)),
    add: (sha) => {
      mkdirSync(passed, { recursive: true });
      writeFileSync(join(passed, sha), `${new Date().toISOString()}\n`);
    },
    begin: (sha) => {
      if (sha === null) rmSync(start, { force: true });
      else writeFileSync(start, sha);
    },
    begun: () => (existsSync(start) ? readFileSync(start, 'utf8').trim() || null : null),
  };
}
