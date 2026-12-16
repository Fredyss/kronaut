import { afterAll, expect, it } from 'vitest';
import { lint, removeSandbox } from './biome-testing.ts';

afterAll(removeSandbox);

const WRITES = 'apps/web/src/content/x/writes.ts';
const SHELL = 'apps/web/src/base/locale/x.ts';
const DECLARE = 'declare function useWriteKey(kind?: string): unknown;\n';

it.each([
  [WRITES, `${DECLARE}export const k = useWriteKey();\n`],
  [WRITES, `${DECLARE}declare const kind: string;\nexport const k = useWriteKey(kind);\n`],
  [WRITES, `${DECLARE}export const k = useWriteKey(\`create\`);\n`],
  [WRITES, `${DECLARE}export const k = useWriteKey('upsert');\n`],
  [WRITES, 'declare function writeKey(o: object): unknown;\nexport const k = writeKey({});\n'],
])('flags a write key whose kind is not a literal kind in %s', (path, code) => {
  expect(lint(path, code).rules).toContain('plugin/noUnkindWriteKey');
});

it.each(["'create'", '"replace"', "'repeatable-create'", "'copy'", "'delete'"])(
  'accepts the literal kind %s',
  (kind) => {
    expect(lint(WRITES, `${DECLARE}export const k = useWriteKey(${kind});\n`).rules).not.toContain(
      'plugin/noUnkindWriteKey',
    );
  },
);

it.each([
  "import { Temporal } from 'temporal-polyfill';\nexport const t = Temporal;\n",
  "import 'temporal-polyfill/global';\n",
  "export { Temporal } from 'temporal-polyfill';\n",
  "export const t = import('temporal-polyfill');\n",
])('keeps temporal-polyfill out of the app shell: %s', (code) => {
  expect(lint(SHELL, code).rules).toContain('plugin/noShellTemporal');
});

it('lets a feature and a shell test load temporal-polyfill', () => {
  const code = "import { Temporal } from 'temporal-polyfill';\nexport const t = Temporal;\n";
  expect(lint('apps/web/src/content/x/time.ts', code).rules).not.toContain(
    'plugin/noShellTemporal',
  );
  expect(lint('apps/web/src/base/x.test.ts', code).rules).not.toContain('plugin/noShellTemporal');
});
