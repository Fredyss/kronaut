import { markPassed } from './gate-mark.ts';
import { fileMarks, git } from './marks.ts';

process.stderr.write(`${markPassed(git, fileMarks())}\n`);
