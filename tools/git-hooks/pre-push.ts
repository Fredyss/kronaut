import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { judgePush } from './push-plan.ts';

const verdict = judgePush(readFileSync(0, 'utf8'), process.argv[2] ?? 'origin', {
  git: (...args) => {
    const result = spawnSync('git', args, { encoding: 'utf8' });
    return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
  },
  dirHasDbTests: (dir) => {
    try {
      return readdirSync(dir || '.').some((name) => name.endsWith('.db.test.ts'));
    } catch {
      return false;
    }
  },
  passes: (command, args) => spawnSync(command, args, { stdio: ['ignore', 2, 2] }).status === 0,
});
if (verdict.note !== null) process.stderr.write(`pre-push: ${verdict.note}\n`);
process.exit(verdict.push ? 0 : 1);
