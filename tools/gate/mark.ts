import { gateStarted, markPassed } from './gate-mark.ts';
import { fileMarks, git } from './marks.ts';

if (process.argv[2] === 'start') gateStarted(git, fileMarks());
else process.stderr.write(`${markPassed(git, fileMarks())}\n`);
