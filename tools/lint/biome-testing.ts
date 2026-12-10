import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const BIOME = join(ROOT, 'node_modules', '.bin', 'biome');
const PLUGIN_DIR = join(ROOT, 'tools', 'biome');
const SANDBOX = mkdtempSync(join(tmpdir(), 'kronaut-biome-'));

export const PLUGIN_BY_MESSAGE = new Map(
  readdirSync(PLUGIN_DIR)
    .filter((file) => file.endsWith('.grit'))
    .map((file) => {
      const message = /message\s*=\s*"([^"]+)"/.exec(readFileSync(join(PLUGIN_DIR, file), 'utf8'));
      return [message?.[1] ?? file, `plugin/${file.slice(0, -'.grit'.length)}`] as const;
    }),
);

interface Diagnostic {
  category: string;
  message: string;
}

interface LintResult {
  status: number | null;
  rules: string[];
}

export function lint(path: string, code: string): LintResult {
  const dir = mkdtempSync(join(SANDBOX, 'case-'));
  cpSync(join(ROOT, 'biome.json'), join(dir, 'biome.json'));
  cpSync(PLUGIN_DIR, join(dir, 'tools', 'biome'), { recursive: true });
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), code);
  const result = spawnSync(
    BIOME,
    ['lint', '--vcs-enabled=false', '--reporter=json', '--max-diagnostics=none', path],
    { cwd: dir, encoding: 'utf8' },
  );
  const report = result.stdout.split('\n').find((line) => line.startsWith('{'));
  if (report === undefined) throw new Error(`biome produced no report: ${result.stderr}`);
  const diagnostics = (JSON.parse(report) as { diagnostics: Diagnostic[] }).diagnostics;
  return {
    status: result.status,
    rules: diagnostics.map((d) =>
      d.category === 'plugin' ? (PLUGIN_BY_MESSAGE.get(d.message) ?? d.message) : d.category,
    ),
  };
}

export function removeSandbox(): void {
  rmSync(SANDBOX, { recursive: true, force: true });
}
