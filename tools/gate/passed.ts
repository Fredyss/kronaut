import { gateProblem } from './gate-mark.ts';
import { fileMarks, git } from './marks.ts';

const problem = gateProblem(process.argv[2] ?? 'HEAD', git, fileMarks());
if (problem !== null) process.stderr.write(`${problem}\n`);
process.exit(problem === null ? 0 : 1);
