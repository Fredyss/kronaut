import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Git } from '../git-hooks/push-plan.ts';
import type { Marks } from './gate-mark.ts';

export const git: Git = (...args) => {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
};

// The common git dir is shared by every worktree, so a pass recorded in one is seen from all.
export function fileMarks(): Marks {
  const common = git('rev-parse', '--git-common-dir');
  const dir = join(resolve(common.out), 'kronaut', 'gate-passed');
  return {
    has: (sha) => existsSync(join(dir, sha)),
    add: (sha) => {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, sha), `${new Date().toISOString()}\n`);
    },
  };
}
