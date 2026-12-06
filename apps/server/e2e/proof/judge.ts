import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { type ApiConfig, readRun } from './api.ts';
import { accessFromEnv, ConfigError } from './headers.ts';
import { showsLoggedOut } from './permalink.ts';
import { redact } from './redact.ts';
import { toolCalls } from './transcript.ts';
import { judge, type Mode, type RunPost, type Verdict } from './verdict.ts';

const ENV = ['KRONAUT_URL', 'KRONAUT_WORKSPACE', 'KRONAUT_JUDGE_KEY'] as const;

function env(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') throw new Error(`${name} is not set`);
  return value;
}

function options() {
  const { values } = parseArgs({
    options: {
      token: { type: 'string' },
      since: { type: 'string' },
      mode: { type: 'string' },
      providers: { type: 'string' },
      log: { type: 'string' },
      out: { type: 'string' },
    },
  });
  const { token, since, mode, providers, log, out } = values;
  if (
    !token ||
    !since ||
    !providers ||
    !log ||
    !out ||
    (mode !== 'standing' && mode !== 'person')
  ) {
    throw new Error(
      'usage: judge --token T --since ISO --mode standing|person --providers a,b --log run.jsonl --out dir',
    );
  }
  return { token, since, mode: mode as Mode, providers: providers.split(','), log, out };
}

type Opts = ReturnType<typeof options>;
type Outcome = { verdict: Verdict; posts: readonly RunPost[] };

async function evaluate(opts: Opts, api: ApiConfig, raw: string): Promise<Outcome> {
  try {
    const run = await readRun(api, opts.token, opts.since);
    const urls = run.posts.flatMap((p) => p.destinations.flatMap((d) => d.remoteUrl ?? []));
    const permalinks = await showsLoggedOut(urls, opts.token);
    return {
      verdict: judge({ ...opts, ...run, calls: toolCalls(raw), permalinks }),
      posts: run.posts,
    };
  } catch (error) {
    if (error instanceof ConfigError) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    return { verdict: { pass: false, failures: [`not judged: ${reason}`] }, posts: [] };
  }
}

async function main(): Promise<boolean> {
  const opts = options();
  const [baseUrl, workspaceId, key] = ENV.map(env) as [string, string, string];
  const access = accessFromEnv(process.env);
  const secrets = [
    key,
    process.env.KRONAUT_AGENT_KEY ?? '',
    access?.clientId ?? '',
    access?.clientSecret ?? '',
  ];
  const raw = await readFile(opts.log, 'utf8');
  await mkdir(opts.out, { recursive: true });
  await writeFile(join(opts.out, `${opts.token}.jsonl`), redact(raw, secrets));
  const { verdict, posts } = await evaluate(opts, { baseUrl, workspaceId, key, access }, raw);
  const record = { run: opts.token, mode: opts.mode, ...verdict, posts };
  await writeFile(
    join(opts.out, `${opts.token}.verdict.json`),
    redact(JSON.stringify(record, null, 2), secrets),
  );
  process.stdout.write(`${opts.token} ${verdict.pass ? 'PASS' : 'FAIL'}\n`);
  for (const failure of verdict.failures) process.stdout.write(`  - ${failure}\n`);
  return verdict.pass;
}

try {
  process.exitCode = (await main()) ? 0 : 1;
} catch (error) {
  if (!(error instanceof ConfigError)) throw error;
  process.stderr.write(`config error, run not judged: ${error.message}\n`);
  process.exitCode = 2;
}
