import { spawnSync } from 'node:child_process';
import { driftProblem, GEN_DIR } from './drift.ts';

const status = spawnSync(
  'git',
  ['status', '--porcelain', '--untracked-files=normal', '--', GEN_DIR],
  {
    encoding: 'utf8',
  },
);
const problem = driftProblem({ ok: status.status === 0, out: (status.stdout ?? '').trim() });
if (problem !== null) {
  process.stderr.write(`${problem}\n`);
  process.exit(1);
}
