import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { type FeatureMap, featureMapProblems } from './feature-map.ts';

const FEATURES = join(import.meta.dirname, 'features');
const DRIVES = join(import.meta.dirname, '../../apps/server/e2e/verify/drives');

function repoMap(): FeatureMap {
  const files = readdirSync(FEATURES).filter(
    (file) => file.endsWith('.md') && file !== 'README.md',
  );
  return {
    index: readFileSync(join(FEATURES, 'README.md'), 'utf8'),
    features: new Map(
      files.map((file) => [file.replace(/\.md$/, ''), readFileSync(join(FEATURES, file), 'utf8')]),
    ),
    driveFiles: readdirSync(DRIVES).filter(
      (file) => file.endsWith('.ts') && !['index.ts', 'support.ts'].includes(file),
    ),
    registry: readFileSync(join(DRIVES, 'index.ts'), 'utf8'),
  };
}

const GOOD =
  '# Thing\n\n## Sub-features\n\n## How a user gets there\n\n## Driving it\n\n## Gotchas\n';

function map(overrides: Partial<FeatureMap>): FeatureMap {
  return {
    index: '- [Thing](./thing.md)\n',
    features: new Map([['thing', GOOD]]),
    driveFiles: ['thing.ts'],
    registry: "import { thing } from './thing.ts';",
    ...overrides,
  };
}

describe('feature map', () => {
  it('the repo map has no problems', () => {
    expect(featureMapProblems(repoMap())).toEqual([]);
  });

  it('accepts a complete map', () => {
    expect(featureMapProblems(map({}))).toEqual([]);
  });

  it('flags a missing or reordered section', () => {
    const missing = GOOD.replace('## Gotchas\n', '');
    const reordered = '## Driving it\n## Sub-features\n## How a user gets there\n## Gotchas\n';
    expect(featureMapProblems(map({ features: new Map([['thing', missing]]) }))).toEqual([
      expect.stringContaining('features/thing.md: needs exactly these ## sections'),
    ]);
    expect(featureMapProblems(map({ features: new Map([['thing', reordered]]) }))).toHaveLength(1);
  });

  it('flags a feature the index does not link, links twice or links but lacks', () => {
    expect(featureMapProblems(map({ index: '' }))).toEqual([
      'features/README.md: links thing.md 0 times, not once',
    ]);
    expect(featureMapProblems(map({ index: '[a](./thing.md) [b](./thing.md)' }))).toEqual([
      'features/README.md: links thing.md 2 times, not once',
    ]);
    expect(featureMapProblems(map({ index: '[a](./thing.md) [b](./gone.md)' }))).toEqual([
      'features/README.md: links gone.md, which does not exist',
    ]);
  });

  it('flags a feature without a drive and a drive without a feature or registration', () => {
    expect(featureMapProblems(map({ driveFiles: [] }))).toEqual([
      'features/thing.md: no drive at apps/server/e2e/verify/drives/thing.ts',
    ]);
    expect(featureMapProblems(map({ driveFiles: ['thing.ts', 'other.ts'] }))).toEqual([
      'drives/other.ts: no feature file at tools/verify/features/other.md',
      'drives/index.ts: does not register ./other.ts',
    ]);
  });
});
