export const SECTIONS = ['Sub-features', 'How a user gets there', 'Driving it', 'Gotchas'] as const;

export interface FeatureMap {
  readonly index: string;
  readonly features: ReadonlyMap<string, string>;
  readonly driveFiles: readonly string[];
  readonly registry: string;
}

function headings(markdown: string): string[] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).trim());
}

function sectionProblems(name: string, markdown: string): string[] {
  const found = headings(markdown);
  if (found.length === SECTIONS.length && SECTIONS.every((section, i) => found[i] === section)) {
    return [];
  }
  return [
    `features/${name}.md: needs exactly these ## sections in order: ${SECTIONS.join(', ')}; found: ${found.join(', ') || 'none'}`,
  ];
}

function indexProblems(map: FeatureMap): string[] {
  const linked = [...map.index.matchAll(/\]\(\.\/([a-z0-9-]+)\.md\)/g)].map((match) => match[1]);
  const problems: string[] = [];
  for (const name of map.features.keys()) {
    const count = linked.filter((link) => link === name).length;
    if (count !== 1) problems.push(`features/README.md: links ${name}.md ${count} times, not once`);
  }
  for (const link of new Set(linked)) {
    if (link !== undefined && !map.features.has(link)) {
      problems.push(`features/README.md: links ${link}.md, which does not exist`);
    }
  }
  return problems;
}

function driveProblems(map: FeatureMap): string[] {
  const drives = new Set(map.driveFiles.map((file) => file.replace(/\.ts$/, '')));
  const problems: string[] = [];
  for (const name of map.features.keys()) {
    if (!drives.has(name)) {
      problems.push(`features/${name}.md: no drive at apps/server/e2e/verify/drives/${name}.ts`);
    }
  }
  for (const name of drives) {
    if (!map.features.has(name)) {
      problems.push(`drives/${name}.ts: no feature file at tools/verify/features/${name}.md`);
    }
    if (!map.registry.includes(`from './${name}.ts'`)) {
      problems.push(`drives/index.ts: does not register ./${name}.ts`);
    }
  }
  return problems;
}

export function featureMapProblems(map: FeatureMap): string[] {
  return [
    ...[...map.features].flatMap(([name, markdown]) => sectionProblems(name, markdown)),
    ...indexProblems(map),
    ...driveProblems(map),
  ];
}
