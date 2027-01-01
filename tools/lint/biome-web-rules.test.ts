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

it.each(["'create'", '"replace"', "'repeatable-create'", "'copy'", "'delete'", "'set'"])(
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

it.each([
  "import { idempotency } from '../../base/api/idempotency.ts';\nexport const i = idempotency;\n",
  "export const h = { 'Idempotency-Key': crypto.randomUUID() };\n",
  'export const h = { "idempotency-key": "k" };\n',
  "export const name = 'Idempotency-Key';\n",
])('flags a hand-made write key: %s', (code) => {
  expect(lint(WRITES, code).rules).toContain('plugin/noHandMadeWriteKey');
});

it('leaves the save session, base/api and tests their own keys', () => {
  const code = "export const h = { 'Idempotency-Key': 'k' };\n";
  for (const path of [
    'apps/web/src/composer/compose/submit/submit.ts',
    'apps/web/src/base/api/write-key.ts',
    'apps/web/src/content/x/writes.test.ts',
  ]) {
    expect(lint(path, code).rules).not.toContain('plugin/noHandMadeWriteKey');
  }
});

it('flags a per-target key without a literal kind', () => {
  const code =
    'declare function useWriteKeys(k?: string): unknown;\nexport const k = useWriteKeys();\n';
  expect(lint(WRITES, code).rules).toContain('plugin/noUnkindWriteKey');
});
