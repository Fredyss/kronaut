import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { nestedLintConfigs, repoFiles } from './lint-configs.ts';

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
    ];
    const root = [
      'biome.json',
      '.oxlintrc.json',
      '.jscpd.json',
      '.fallowrc.json',
      '.eslintignore',
      '.gitignore',
    ];
    const lookalikes = ['apps/web/src/biome.json.ts', 'docs/notbiome.json', 'tools/biome/x.grit'];
    expect(nestedLintConfigs([...nested, ...root, ...lookalikes])).toEqual(nested);
  });
});
