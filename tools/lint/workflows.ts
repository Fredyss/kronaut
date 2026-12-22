import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = '.github/workflows';
const PRIVILEGED_TRIGGER =
  /\b(?:pull_request_target|workflow_run|issue_comment|pull_request_review(?:_comment)?|issues|discussion(?:_comment)?)\b/;
const PULL_REQUEST_TRIGGER = /\bpull_request\b/;
const RULES: readonly (readonly [string, RegExp])[] = [
  ['reads a secret', /\$\{\{[^}]*(?<![\w-])secrets(?![\w-])|^\s*secrets:/m],
  ['grants a write permission', /(?:^|[{,])\s*(?:[\w-]+|"[\w-]+"): *["']?write(?:-all)?\b/m],
  ['uses an environment', /^\s*environment:/m],
  ['runs on its own runner', /self-hosted/],
];

export function workflows(root: string): Map<string, string> {
  return new Map(
    readdirSync(join(root, FOLDER))
      .filter((file) => /\.ya?ml$/.test(file))
      .map((file) => [file, readFileSync(join(root, FOLDER, file), 'utf8')]),
  );
}

function withoutComments(source: string): string {
  return source.replace(/(^|\s)#.*$/gm, '$1');
}

function triggers(source: string): string {
  return /^(?:on|"on"|'on'):.*(?:\n(?:[ \t].*)?)*/m.exec(source)?.[0] ?? '';
}

export function forkRisks(sources: ReadonlyMap<string, string>): string[] {
  return [...sources].flatMap(([file, raw]) => {
    const source = withoutComments(raw);
    const on = triggers(source);
    const risks = [
      ...(on === '' ? ['has no readable triggers'] : []),
      ...(PRIVILEGED_TRIGGER.test(on) ? ['runs with secrets on an outside event'] : []),
      ...(/^permissions: *\{\}\s*$/m.test(source) ? [] : ['leaves the default permissions open']),
      ...(PULL_REQUEST_TRIGGER.test(on)
        ? RULES.filter(([, rule]) => rule.test(source)).map(([risk]) => risk)
        : []),
    ];
    return risks.map((risk) => `${file} ${risk}`);
  });
}
