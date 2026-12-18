import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parsePrState } from './parse.ts';
import { type PrState, readinessProblems } from './verdict.ts';

function run(command: string, args: string[]): string {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`pr-ready: \`${command} ${args.join(' ')}\` failed\n${result.stderr}`);
    process.exit(2);
  }
  return result.stdout;
}

function repo(): { owner: string; name: string } {
  const url = run('git', ['remote', 'get-url', 'origin']).trim();
  const match = /github\.com[:/]([^/]+)\/(.+?)(?:\.git)?$/.exec(url);
  if (match?.[1] === undefined || match[2] === undefined) {
    process.stderr.write(`pr-ready: origin is not a GitHub remote: ${url}\n`);
    process.exit(2);
  }
  return { owner: match[1], name: match[2] };
}

function parseOrExit(answer: string): PrState {
  try {
    return parsePrState(JSON.parse(answer));
  } catch (error) {
    process.stderr.write(`pr-ready: GitHub's answer did not read as a pull request: ${error}\n`);
    process.exit(2);
  }
}

const number = Number(process.argv[2]);
if (!Number.isInteger(number) || number <= 0) {
  process.stderr.write('usage: pnpm pr-ready <pr-number>\n');
  process.exit(2);
}
const { owner, name } = repo();
const query = fileURLToPath(new URL('./ready.graphql', import.meta.url));
const answer = run('gh', [
  'api',
  'graphql',
  '-F',
  `query=@${query}`,
  '-F',
  `owner=${owner}`,
  '-F',
  `name=${name}`,
  '-F',
  `number=${number}`,
]);
const state = parseOrExit(answer);
// The review routine posts its reviews as the repo owner's account.
const problems = readinessProblems(state, owner);
const head = state.head.slice(0, 8);
if (problems.length === 0) {
  process.stdout.write(`#${number} is ready at ${head}.\n`);
} else {
  process.stdout.write(`#${number} is not ready at ${head}:\n${problems.join('\n')}\n`);
}
process.exit(problems.length === 0 ? 0 : 1);
