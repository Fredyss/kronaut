import { execFileSync } from 'node:child_process';

const LINT_CONFIG =
  /(?:^|\/)(?:biome\.jsonc?|\.oxlintrc\.jsonc?|oxlint\.config\.[cm]?[jt]s|\.eslintrc(?:\.[a-z]+)?|eslint\.config\.[cm]?[jt]s|\.eslintignore|\.gitignore|\.jscpd\.json|\.fallowrc\.jsonc?)$/;

export function repoFiles(root: string): string[] {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard'];
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
}

export function nestedLintConfigs(files: readonly string[]): string[] {
  return files.filter((file) => file.includes('/') && LINT_CONFIG.test(file));
}
