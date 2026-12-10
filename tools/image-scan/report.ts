export interface Finding {
  key: string;
  id: string;
  pkg: string;
  installed: string;
  fixed: string;
  severity: string;
}

type Fields = Map<string, unknown>;

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function fields(value: unknown): Fields | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return new Map(Object.entries(value));
}

function text(entry: Fields, name: string): string {
  const value = entry.get(name);
  return typeof value === 'string' ? value : '';
}

function finding(prefix: string, item: unknown): Finding | null {
  const entry = fields(item);
  const id = entry?.get('VulnerabilityID');
  const pkg = entry?.get('PkgName');
  if (entry == null || typeof id !== 'string' || typeof pkg !== 'string') return null;
  return {
    key: `${prefix}|${id}|${pkg}`,
    id,
    pkg,
    installed: text(entry, 'InstalledVersion'),
    fixed: text(entry, 'FixedVersion'),
    severity: text(entry, 'Severity'),
  };
}

function resultFindings(item: unknown): Finding[] | null {
  const result = fields(item);
  const kind = result?.get('Class');
  const type = result?.get('Type');
  if (result == null || typeof kind !== 'string' || typeof type !== 'string') return null;
  const list: unknown = result.get('Vulnerabilities') ?? [];
  if (!Array.isArray(list)) return null;
  const found: Finding[] = [];
  for (const vulnerability of list) {
    const parsed = finding(`${kind}|${type}`, vulnerability);
    if (parsed === null) return null;
    found.push(parsed);
  }
  return found;
}

export function parseReport(raw: string): Finding[] | null {
  const root = fields(parseJson(raw));
  const results: unknown = root?.get('Results');
  if (root?.get('SchemaVersion') !== 2 || !Array.isArray(results) || results.length === 0)
    return null;
  const byKey = new Map<string, Finding>();
  for (const result of results) {
    const found = resultFindings(result);
    if (found === null) return null;
    for (const item of found) if (!byKey.has(item.key)) byKey.set(item.key, item);
  }
  return [...byKey.values()];
}

export function addedFindings(base: Finding[], head: Finding[]): Finding[] {
  const known = new Set(base.map((item) => item.key));
  return head.filter((item) => !known.has(item.key));
}

export function describeFinding(item: Finding): string {
  return `${item.id} ${item.pkg} ${item.installed} (fixed in ${item.fixed || 'n/a'}) ${item.severity}`;
}
