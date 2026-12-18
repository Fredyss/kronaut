import { execFileSync } from 'node:child_process';

const LINT_CONFIG =
  /(?:^|\/)(?:\.?biome\.jsonc?|\.ignore|\.oxlintrc\.jsonc?|oxlint\.config\.[cm]?[jt]s|\.eslintrc(?:\.[a-z]+)?|eslint\.config\.[cm]?[jt]s|\.eslintignore|\.gitignore|\.jscpd\.json|\.?fallow(?:rc)?(?:\.config)?\.(?:jsonc?|ya?ml|toml|mjs)|\.fallowrc)$/;

// A git hook exports GIT_DIR and friends, which would point git at the hook's repo instead of `root`.
// Config passed through GIT_CONFIG_* (e.g. safe.directory in a container) is kept.
const REPO_SELECTING = new Set([
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_COMMON_DIR',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_GRAFT_FILE',
  'GIT_SHALLOW_FILE',
  'GIT_PREFIX',
  'GIT_NAMESPACE',
]);

export function gitEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !REPO_SELECTING.has(key)),
  );
}

export function repoFiles(root: string): string[] {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8', env: gitEnv() });
  return listed.split('\0').filter(Boolean);
}

export function nestedLintConfigs(files: readonly string[]): string[] {
  return files.filter((file) => file.includes('/') && LINT_CONFIG.test(file));
}
