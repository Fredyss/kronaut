import { execFileSync } from 'node:child_process';

const LINT_CONFIG =
  /(?:^|\/)(?:\.?biome\.jsonc?|\.ignore|\.oxlintrc\.jsonc?|oxlint\.config\.[cm]?[jt]s|\.eslintrc(?:\.[a-z]+)?|eslint\.config\.[cm]?[jt]s|\.eslintignore|\.gitignore|\.jscpd\.json|\.fallowrc\.jsonc?|\.?fallow\.toml)$/;

// A git hook exports GIT_DIR and friends, which would point git at the hook's repo instead of `root`.
export function gitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
}

export function repoFiles(root: string): string[] {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8', env: gitEnv() });
  return listed.split('\0').filter(Boolean);
}

export function nestedLintConfigs(files: readonly string[]): string[] {
  return files.filter((file) => file.includes('/') && LINT_CONFIG.test(file));
}
