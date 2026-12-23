import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

type Fields = Readonly<Record<string, unknown>>;

const FOLDER = '.github/workflows';
const FORK_TRIGGERS = ['pull_request', 'workflow_call'];
const TRIGGERS = [
  ...FORK_TRIGGERS,
  'push',
  'schedule',
  'workflow_dispatch',
  'branch_protection_rule',
];
const HOSTED_RUNNERS: readonly unknown[] = ['ubuntu-latest'];
const HARMLESS_ACCESS: readonly unknown[] = ['read', 'none', 'read-all'];
const SECRETS_CONTEXT = /\$\{\{(?:'[^']*'|(?!\}\})[^'])*?(?<![\w-])secrets(?![\w-])/i;

export function workflows(root: string): Map<string, string> {
  return new Map(
    readdirSync(join(root, FOLDER))
      .filter((file) => /\.ya?ml$/.test(file))
      .map((file) => [file, readFileSync(join(root, FOLDER, file), 'utf8')]),
  );
}

function fields(value: unknown): Fields {
  return typeof value === 'object' && value !== null ? (value as Fields) : {};
}

function triggers(on: unknown): string[] {
  if (typeof on === 'string') return [on];
  return Array.isArray(on) ? on.map(String) : Object.keys(fields(on));
}

function readsSecret(value: unknown): boolean {
  if (typeof value === 'string') return SECRETS_CONTEXT.test(value);
  return Object.values(fields(value)).some(readsSecret);
}

function grantsWrite(permissions: unknown): boolean {
  const access =
    typeof permissions === 'string' ? [permissions] : Object.values(fields(permissions));
  return access.some((level) => !HARMLESS_ACCESS.includes(level));
}

function runsOutside(job: Fields): boolean {
  const { uses } = job;
  return typeof uses === 'string'
    ? !uses.startsWith('./')
    : !HOSTED_RUNNERS.includes(job['runs-on']);
}

function jobRisks(job: Fields): string[] {
  return [
    ...(job.secrets === undefined ? [] : ['passes secrets on']),
    ...(grantsWrite(job.permissions) ? ['grants a write permission'] : []),
    ...(job.environment === undefined ? [] : ['uses an environment']),
    ...(runsOutside(job) ? ['runs outside the known hosted runners'] : []),
  ];
}

function closed(permissions: unknown): boolean {
  return typeof permissions === 'object' && Object.keys(permissions ?? { open: true }).length === 0;
}

export function forkRisks(sources: ReadonlyMap<string, string>): string[] {
  return [...sources].flatMap(([file, source]) => {
    const workflow = fields(parse(source));
    const on = triggers(workflow.on);
    const unknown = on.filter((trigger) => !TRIGGERS.includes(trigger));
    const risks = [
      ...(on.length === 0 ? ['has no readable triggers'] : []),
      ...unknown.map((trigger) => `runs on the unreviewed event ${trigger}`),
      ...(closed(workflow.permissions) ? [] : ['leaves the default permissions open']),
    ];
    if (on.some((trigger) => FORK_TRIGGERS.includes(trigger))) {
      if (readsSecret(workflow)) risks.push('reads a secret');
      risks.push(...Object.values(fields(workflow.jobs)).flatMap((job) => jobRisks(fields(job))));
    }
    return risks.map((risk) => `${file} ${risk}`);
  });
}
