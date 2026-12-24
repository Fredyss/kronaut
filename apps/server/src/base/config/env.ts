import { readFileSync } from 'node:fs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BASE64 = /^[A-Za-z0-9+/_-]+={0,2}$/;
const MIN_SECRET_BYTES = 32;
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]']);

export type Env = Readonly<Record<string, string | undefined>>;
export type ReadFile = (path: string) => string;

export class ConfigError extends Error {
  readonly variable: string;

  constructor(variable: string, message: string) {
    super(`${variable}: ${message}`);
    this.name = 'ConfigError';
    this.variable = variable;
  }
}

export function defaultReadFile(path: string): string {
  return readFileSync(path, 'utf8');
}

function present(value: string | undefined): value is string {
  return value !== undefined && value !== '';
}

export function envValue(
  env: Env,
  name: string,
  readFile: ReadFile = defaultReadFile,
): string | undefined {
  const direct = env[name];
  const file = env[`${name}_FILE`];
  if (present(direct) && present(file)) {
    throw new ConfigError(name, 'set the variable or its _FILE form, not both');
  }
  if (present(file)) {
    let content: string;
    try {
      content = readFile(file);
    } catch {
      throw new ConfigError(name, 'cannot read the _FILE path');
    }
    const trimmed = content.trim();
    return trimmed === '' ? undefined : trimmed;
  }
  return present(direct) ? direct : undefined;
}

export function requireEnv(env: Env, name: string, readFile?: ReadFile): string {
  const value = envValue(env, name, readFile);
  if (value === undefined) throw new ConfigError(name, 'is required');
  return value;
}

export function parseBaseUrl(name: string, value: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ConfigError(name, 'must be an absolute URL');
  }
  const local = LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    throw new ConfigError(name, 'must use https');
  }
  if (url.username !== '' || url.password !== '' || url.search !== '' || url.hash !== '') {
    throw new ConfigError(name, 'must not carry credentials, a query or a fragment');
  }
  if (url.pathname !== '/') throw new ConfigError(name, 'must not have a path');
  return url;
}

export function parseSecret(name: string, value: string): Uint8Array {
  if (!BASE64.test(value)) throw new ConfigError(name, 'must be base64');
  const decoded = Buffer.from(
    value,
    value.includes('-') || value.includes('_') ? 'base64url' : 'base64',
  );
  if (decoded.length < MIN_SECRET_BYTES) {
    decoded.fill(0);
    throw new ConfigError(name, `must decode to at least ${MIN_SECRET_BYTES} bytes`);
  }
  return new Uint8Array(decoded);
}

export function parseUuid(name: string, value: string): string {
  const lowered = value.toLowerCase();
  if (!UUID.test(lowered)) throw new ConfigError(name, 'must be a uuid');
  return lowered;
}
