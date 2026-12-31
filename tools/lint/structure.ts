import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { appFile, isBase, WIRING_FOLDERS } from './folders.ts';

export type ImportGraph = ReadonlyMap<string, readonly string[]>;

interface PackageJson {
  readonly name: string;
  readonly exports?: Readonly<Record<string, string>>;
}

const STATIC_IMPORT =
  /^(?:import|export)\s+(?!type\b)(?:(?:[\w$]+\s*,?\s*)?(?:\{[^{}]*\}|\*(?:\s+as\s+[\w$]+)?)?\s*from\s+)?'([^']+)'/gm;
const DYNAMIC_IMPORT = /\bimport\(\s*(?:'([^']+)'|`([^`$]+)`)\s*\)/g;
const GENERATED = /\/paraglide[^/]*\/|\/gen\/|\.gen\.ts$|\.d\.ts$/;
const NOT_SHIPPED = /^apps\/server\/e2e\/|^packages\/db\/scripts\//;
const SRC_ROOT_FILE = /^apps\/(?:server|web)\/src\/[^/]+$/;
const TEST_FILE = /\.test\.tsx?$/;
const ROOT_ENTRYPOINTS = new Set([
  'apps/server/src/api-routes.ts',
  'apps/server/src/cli.ts',
  'apps/server/src/cron.ts',
  'apps/server/src/main.ts',
  'apps/server/src/openapi.ts',
  'apps/server/src/start-broker.ts',
  'apps/server/src/start.ts',
  'apps/web/src/app.tsx',
  'apps/web/src/main.tsx',
  'apps/web/src/page-routes.tsx',
  'apps/web/src/settings-routes.tsx',
]);
const CREDENTIAL_PACKAGE = /^(?:packages\/credentials\/|@kronaut\/credentials(?:\/|$))/;
const CREDENTIAL_STORES = /^apps\/server\/src\/infrastructure\/credentials\//;
const BROKER_TIER = /^apps\/server\/src\/broker\//;
const BROKER_ENTRYPOINT = 'apps/server/src/start-broker.ts';
const SERVER_MAIN = 'apps/server/src/main.ts';
const SERVER_ENTRYPOINTS = new Set([
  'apps/server/src/start.ts',
  BROKER_ENTRYPOINT,
  'apps/server/src/openapi.ts',
]);
const KEYRING_USERS = new Set(['server/infrastructure/credentials', 'server/actors/cli']);
const CREDENTIAL_READERS = new Set([
  'server/broker/channels',
  'server/broker/links',
  'server/broker/meta',
  'server/broker/publish',
  'server/broker/webhooks',
  'server/broker-steps/network',
  'server/broker-steps/refresh',
  'server/infrastructure/credentials',
  'server/records/short-links',
  'server/identity/auth',
  'server/actors/cli',
]);
const ROUTE_FILE = /[/-]routes\.ts$/;
const SRC_ROOT_TEST = /^apps\/[^/]+\/src\/([^/]+?)(?:\.db)?\.test\.tsx?$/;
const HELPER_NAME = /(^|\/)testing(\.tsx?$|\/)/;
const WEB_ROUTE = /^apps\/web\/src\/routes\//;
const ROUTE_GATE = 'apps/web/src/routes/locale-root.tsx';
const RE_EXPORT = /^export\s+(?:type\s+)?\{[^{}]*\}\s+from\s+'[^']+';$/gm;
const DATA_ACCESS = /^(?:@tanstack\/react-query(?:\/|$)|apps\/web\/src\/base\/api\/client\.ts$)/;
const SOURCE_DIR = /^(?:apps|packages)\/[^/]+\/src(?:\/|$)/;
const UNCOUNTED = /\.(?:test|spec)\.[^/]+$/;
const FOLDER_LIMIT = 25;

export function isTesting(path: string): boolean {
  return /\.test\.tsx?$|(^|[/._-])testing([-./_]|$)/.test(path);
}

export function valueImports(source: string): string[] {
  return [...source.matchAll(STATIC_IMPORT), ...source.matchAll(DYNAMIC_IMPORT)].flatMap(
    (match) => match[1] ?? match[2] ?? [],
  );
}

function packageEntries(root: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const folder of readdirSync(join(root, 'packages'))) {
    const manifest = join(root, 'packages', folder, 'package.json');
    if (!existsSync(manifest)) continue;
    const { name, exports: targets } = JSON.parse(readFileSync(manifest, 'utf8')) as PackageJson;
    for (const [entry, target] of Object.entries(targets ?? {})) {
      entries.set(`${name}${entry.slice(1)}`, normalize(join('packages', folder, target)));
    }
  }
  return entries;
}

function workspaceSources(root: string): string[] {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', 'apps', 'packages'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  return listed
    .split('\n')
    .filter((f) => /\.tsx?$/.test(f) && !GENERATED.test(f) && existsSync(join(root, f)));
}

export function repoImportGraph(root: string): ImportGraph {
  const entries = packageEntries(root);
  const resolve = (file: string, specifier: string): string =>
    specifier.startsWith('.')
      ? normalize(join(dirname(file), specifier))
      : (entries.get(specifier) ?? specifier);
  return new Map(
    workspaceSources(root).map((file) => [
      file,
      valueImports(readFileSync(join(root, file), 'utf8')).map((to) => resolve(file, to)),
    ]),
  );
}

function reachableFrom(graph: ImportGraph, start: string): Set<string> {
  const seen = new Set<string>();
  const pending = [...(graph.get(start) ?? [])];
  for (const file of pending) {
    if (seen.has(file) || !graph.has(file)) continue;
    seen.add(file);
    pending.push(...(graph.get(file) ?? []));
  }
  return seen;
}

export function findCycles(graph: ImportGraph): string[][] {
  const reach = new Map([...graph.keys()].map((file) => [file, reachableFrom(graph, file)]));
  const cycles = new Map<string, string[]>();
  for (const [file, seen] of reach) {
    if (!seen.has(file)) continue;
    const members = [...seen].filter((other) => reach.get(other)?.has(file)).sort();
    cycles.set(members.join(), members);
  }
  return [...cycles.values()];
}

export function testingLeaks(graph: ImportGraph): string[] {
  return [...graph].flatMap(([file, targets]) =>
    isTesting(file) || NOT_SHIPPED.test(file)
      ? []
      : targets.filter(isTesting).map((target) => `${file} -> ${target}`),
  );
}

export function misplacedTests(graph: ImportGraph): string[] {
  return [...graph.keys()].filter((file) => {
    const [, subject] = SRC_ROOT_TEST.exec(file) ?? [];
    if (subject !== undefined) {
      const stem = join(dirname(file), subject);
      return !graph.has(`${stem}.ts`) && !graph.has(`${stem}.tsx`);
    }
    return isTesting(file) && !file.includes('.test.') && !HELPER_NAME.test(file);
  });
}

function featureFile(file: string): { app: string; feature: string; path: string } | undefined {
  const found = appFile(file);
  if (found?.folder === undefined || isTesting(file)) return undefined;
  return { app: found.app, feature: found.folder, path: found.path };
}

export function featureImports(graph: ImportGraph): string[] {
  const imports = new Set<string>();
  for (const [file, targets] of graph) {
    const source = featureFile(file);
    if (source === undefined || WIRING_FOLDERS.has(source.feature)) continue;
    for (const target of targets.map(featureFile)) {
      if (target === undefined || target.feature === source.feature) continue;
      if (target.app === source.app && isBase(target.feature)) continue;
      imports.add(`${source.feature} -> ${target.path}`);
    }
  }
  return [...imports].sort();
}

function folderNode(file: string, app: string): string | undefined {
  const found = appFile(file);
  if (found?.app !== app || isTesting(file)) return undefined;
  const { folder, path } = found;
  return folder === undefined || WIRING_FOLDERS.has(folder) ? path : folder.slice(app.length + 1);
}

export function folderCycles(graph: ImportGraph, app: string): string[][] {
  const folders = new Map<string, Set<string>>();
  for (const [file, targets] of graph) {
    const from = folderNode(file, app);
    if (from === undefined) continue;
    const edges = folders.get(from) ?? new Set();
    folders.set(from, edges);
    for (const to of targets.map((target) => folderNode(target, app))) {
      if (to !== undefined && to !== from) edges.add(to);
    }
  }
  return findCycles(new Map([...folders].map(([folder, edges]) => [folder, [...edges]])));
}

export function baseLeaks(graph: ImportGraph): string[] {
  return [...graph]
    .flatMap(([file, targets]) => {
      const source = featureFile(file);
      if (source === undefined || !isBase(source.feature)) return [];
      return targets
        .filter((target) => {
          if (SRC_ROOT_FILE.test(target)) return true;
          const feature = featureFile(target)?.feature;
          return feature !== undefined && feature !== source.feature && !isBase(feature);
        })
        .map((target) => `${file} -> ${target}`);
    })
    .sort();
}

export function rootFiles(graph: ImportGraph): string[] {
  return [...graph.keys()]
    .filter(
      (file) => SRC_ROOT_FILE.test(file) && !TEST_FILE.test(file) && !ROOT_ENTRYPOINTS.has(file),
    )
    .sort();
}

function mayImport(file: string, target: string): boolean {
  const feature = featureFile(file)?.feature ?? '';
  if (CREDENTIAL_PACKAGE.test(target))
    return SERVER_ENTRYPOINTS.has(file) || KEYRING_USERS.has(feature);
  if (CREDENTIAL_STORES.test(target)) return CREDENTIAL_READERS.has(feature);
  return true;
}

export function credentialLeaks(graph: ImportGraph): string[] {
  return [...graph]
    .flatMap(([file, targets]) =>
      isTesting(file) || NOT_SHIPPED.test(file) || file.startsWith('packages/credentials/')
        ? []
        : targets
            .filter((target) => !mayImport(file, target))
            .map((target) => `${file} -> ${target}`),
    )
    .sort();
}

function importsBroker(file: string, target: string): boolean {
  return target === BROKER_ENTRYPOINT && file !== SERVER_MAIN && !NOT_SHIPPED.test(file);
}

export function brokerLeaks(graph: ImportGraph): string[] {
  return [...graph]
    .flatMap(([file, targets]) =>
      isTesting(file) || file === BROKER_ENTRYPOINT || BROKER_TIER.test(file)
        ? []
        : targets
            .filter((target) => BROKER_TIER.test(target) || importsBroker(file, target))
            .map((target) => `${file} -> ${target}`),
    )
    .sort();
}

export function routeImports(graph: ImportGraph): string[] {
  return featureImports(graph).filter((line) => ROUTE_FILE.test(line));
}

export function fetchingRoutes(graph: ImportGraph): string[] {
  return [...graph]
    .flatMap(([file, targets]) =>
      !WEB_ROUTE.test(file) || isTesting(file)
        ? []
        : targets
            .filter((target) => DATA_ACCESS.test(target))
            .map((target) => `${file} -> ${target}`),
    )
    .sort();
}

export function fatRoutes(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(
      ([file, source]) =>
        WEB_ROUTE.test(file) &&
        !isTesting(file) &&
        file !== ROUTE_GATE &&
        source.replace(RE_EXPORT, '').trim() !== '',
    )
    .map(([file]) => file)
    .sort();
}

export function oversizedFolders(files: Iterable<string>): string[] {
  const counts = new Map<string, number>();
  for (const file of files) {
    const folder = dirname(file);
    if (!SOURCE_DIR.test(folder) || !/\.tsx?$/.test(file)) continue;
    if (UNCOUNTED.test(file) || GENERATED.test(file)) continue;
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count > FOLDER_LIMIT)
    .map(([folder, count]) => `${folder} (${count})`)
    .sort();
}
