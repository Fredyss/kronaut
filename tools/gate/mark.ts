import { randomUUID } from 'node:crypto';
import { gateStarted, markPassed } from './gate-mark.ts';
import { fileMarks, git } from './marks.ts';

if (process.argv[2] === 'start') {
  process.stdout.write(gateStarted(git, fileMarks(), randomUUID()));
} else {
  process.stderr.write(`${markPassed(git, fileMarks(), process.argv[2] ?? '')}\n`);
}
