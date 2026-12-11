import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Io, imageProblems, type Source, type Step } from './run.ts';

const TRIVY =
  'aquasec/trivy:0.76.0@sha256:2416d1f74045b57274df1a340eee6b510cacd73c66a6ccb8da092b117eb7d222';
const CACHE = 'trivy-cache:/root/.cache/trivy';
const TAGS: Record<Source, string> = { head: 'kronaut:ci', base: 'kronaut:base' };
const TAIL_LINES = 30;

type Capture = 'none' | 'stdout' | 'all';

function spawn(command: string, args: string[], capture: Capture): SpawnSyncReturns<string> {
  const stdout = capture === 'none' ? 'inherit' : 'pipe';
  const stderr = capture === 'all' ? 'pipe' : 'inherit';
  return spawnSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    stdio: ['ignore', stdout, stderr],
  });
}

function scanStep(source: Source): Step {
  const result = spawn(
    'docker',
    [
      'run',
      '--rm',
      '-v',
      '/var/run/docker.sock:/var/run/docker.sock',
      '-v',
      CACHE,
      '-v',
      `${process.cwd()}/infra/docker/.trivyignore:/trivyignore:ro`,
      TRIVY,
      'image',
      '--skip-db-update',
      '--scanners',
      'vuln',
      '--severity',
      'HIGH,CRITICAL',
      '--ignore-unfixed',
      '--ignorefile',
      '/trivyignore',
      '--format',
      'json',
      '--exit-code',
      '0',
      TAGS[source],
    ],
    'stdout',
  );
  return { ok: result.status === 0, out: result.stdout ?? '' };
}

function buildStep(source: Source, baseDir: string): Step {
  const dir = source === 'head' ? '.' : baseDir;
  const args = ['build', '--platform', 'linux/amd64', '-f', join(dir, 'infra/docker/Dockerfile')];
  const result = spawn(
    'docker',
    [...args, '-t', TAGS[source], dir],
    source === 'base' ? 'all' : 'none',
  );
  const log = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  process.stderr.write(log);
  return { ok: result.status === 0, out: log.trimEnd().split('\n').slice(-TAIL_LINES).join('\n') };
}

const mode = process.env.MODE;
if (mode !== 'pr' && mode !== 'all') {
  process.stderr.write('MODE must be pr or all.\n');
  process.exit(1);
}
const baseDir = join(mkdtempSync(join(tmpdir(), 'kronaut-base-')), 'src');
let baseCheckedOut = false;
const io: Io = {
  downloadDb: () =>
    spawn('docker', ['run', '--rm', '-v', CACHE, TRIVY, 'image', '--download-db-only'], 'none')
      .status === 0,
  pause: (seconds) => {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, seconds * 1000);
  },
  build: (source) => buildStep(source, baseDir),
  scan: scanStep,
  isMergeCommit: () =>
    spawn('git', ['rev-parse', '--verify', '--quiet', 'HEAD^2'], 'all').status === 0,
  checkoutBase: () => {
    baseCheckedOut =
      spawn('git', ['worktree', 'add', '--detach', baseDir, 'HEAD^1'], 'none').status === 0;
    return baseCheckedOut;
  },
};
const { problems, notes } = imageProblems(mode, io);
if (baseCheckedOut) spawn('git', ['worktree', 'remove', '--force', baseDir], 'none');
for (const note of notes) process.stdout.write(`${note}\n`);
for (const problem of problems) process.stderr.write(`${problem}\n`);
process.exit(problems.length === 0 ? 0 : 1);
