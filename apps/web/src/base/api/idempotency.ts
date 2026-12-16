export interface Keyed {
  readonly fingerprint: string;
  readonly key: string;
}

export function keyFor(previous: Keyed | null, fingerprint: string): Keyed {
  return previous?.fingerprint === fingerprint
    ? previous
    : { fingerprint, key: crypto.randomUUID() };
}

export function idempotency(keyed: Keyed) {
  return { 'Idempotency-Key': keyed.key };
}

function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (typeof value !== 'object' || value === null) return value;
  const entries = Object.entries(value).filter(([, item]) => item !== undefined);
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries.map(([name, item]) => [name, sorted(item)]));
}

export function stableJson(value: unknown): string {
  return JSON.stringify(sorted(value));
}
