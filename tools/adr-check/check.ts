import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { adrProblems } from './adr-rule.ts';

const problems = adrProblems(process.argv[2] ?? 'origin/main', {
  git: (...args) => {
    const result = spawnSync('git', args, { encoding: 'utf8' });
    return { ok: result.status === 0, out: (result.stdout ?? '').trim() };
  },
  readFile: (path) => {
    try {
      return readFileSync(path, 'utf8');
    } catch {
      return null;
    }
  },
  adrExists: (number) => readdirSync('docs/adr').some((name) => name.startsWith(`${number}-`)),
});
for (const problem of problems) process.stderr.write(`${problem}\n`);
process.exit(problems.length === 0 ? 0 : 1);
