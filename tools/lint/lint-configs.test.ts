import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { gitEnv, nestedLintConfigs, repoFiles } from './lint-configs.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('lint configs', () => {
  it('sit only at the repo root', () => {
    const files = repoFiles(ROOT);
    expect(files).toContain('biome.json');
    expect(nestedLintConfigs(files)).toEqual([]);
  });

  it('finds a config or ignore file below the root for every linter the gate runs', () => {
    const nested = [
      'apps/server/src/publish/biome.json',
      'apps/web/biome.jsonc',
      'apps/web/src/.biome.json',
      'packages/ui/.biome.jsonc',
      'apps/server/src/x/.ignore',
      'café/biome.json',
      'packages/core/.oxlintrc.json',
      'packages/core/src/.oxlintrc.jsonc',
      'apps/server/oxlint.config.ts',
      'apps/web/src/.eslintignore',
      'apps/server/src/publish/.gitignore',
      'apps/web/.eslintrc',
      'apps/web/.eslintrc.json',
      'packages/db/eslint.config.mjs',
      'packages/sdk/.jscpd.json',
      'tools/.fallowrc.json',
      'tools/fallow.toml',
      'packages/core/.fallow.toml',
      'packages/core/fallow.jsonc',
      'packages/core/fallow.yml',
      'apps/web/fallow.config.mjs',
      'apps/web/.fallowrc',
      'apps/web/.fallowrc.yaml',
      'apps/server/.fallow.json',
    ];
    const root = [
      'biome.json',
      '.oxlintrc.json',
      '.jscpd.json',
      '.fallowrc.json',
      '.eslintignore',
      '.gitignore',
    ];
    const lookalikes = [
      'apps/web/src/biome.json.ts',
      'docs/notbiome.json',
      'tools/biome/x.grit',
      'tools/fallow',
      'docs/fallow.md',
    ];
    expect(nestedLintConfigs([...nested, ...root, ...lookalikes])).toEqual(nested);
  });

  it('reads paths git would quote, such as non-ASCII names', () => {
    const repo = mkdtempSync(join(tmpdir(), 'kronaut-lint-configs-'));
    onTestFinished(() => rmSync(repo, { recursive: true, force: true }));
    execFileSync('git', ['init', '-q'], { cwd: repo, env: gitEnv() });
    execFileSync('git', ['config', 'core.quotePath', 'true'], { cwd: repo, env: gitEnv() });
    mkdirSync(join(repo, 'café'));
    writeFileSync(join(repo, 'café', 'biome.json'), '{}');
    expect(nestedLintConfigs(repoFiles(repo))).toEqual(['café/biome.json']);
  });

  it('drops the variables that pick a repository and keeps config passed through the environment', () => {
    vi.stubEnv('GIT_DIR', '/elsewhere/.git');
    vi.stubEnv('GIT_INDEX_FILE', '/elsewhere/index');
    vi.stubEnv('GIT_CONFIG_COUNT', '1');
    vi.stubEnv('GIT_CONFIG_GLOBAL', '/etc/gitconfig');
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    const env = gitEnv();
    expect(env).not.toHaveProperty('GIT_DIR');
    expect(env).not.toHaveProperty('GIT_INDEX_FILE');
    expect(env).toMatchObject({ GIT_CONFIG_COUNT: '1', GIT_CONFIG_GLOBAL: '/etc/gitconfig' });
  });
});
