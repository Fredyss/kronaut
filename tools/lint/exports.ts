import { isTesting } from './structure.ts';

const EXPORT_LIMIT = 10;
const SOURCE = /^(?:apps|packages)\/[^/]+\/src\/.+\.tsx?$/;
const PACKAGE_INDEX = /^packages\/[^/]+\/src\/index\.ts$/;
const GENERATED = /\/paraglide[^/]*\/|\/gen\/|\.gen\.ts$|\.d\.ts$/;
const DECLARATION =
  /^export\s+(?:default\b|\*|(?:async\s+)?function\b|(?:abstract\s+)?class\b|(?:const|let)\b)/gm;
const NAMED = /^export\s+\{([^}]*)\}/gm;

export function valueExports(source: string): number {
  const named = [...source.matchAll(NAMED)].flatMap(([, names = '']) =>
    names
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name !== '' && !name.startsWith('type ')),
  );
  return [...source.matchAll(DECLARATION)].length + named.length;
}

export function crowdedFiles(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => SOURCE.test(file) && !PACKAGE_INDEX.test(file))
    .filter(([file]) => !GENERATED.test(file) && !isTesting(file))
    .map(([file, source]) => ({ file, count: valueExports(source) }))
    .filter(({ count }) => count > EXPORT_LIMIT)
    .map(({ file, count }) => `${file} (${count})`)
    .sort();
}
