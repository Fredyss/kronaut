import { readFileSync } from 'node:fs';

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

function defaultReadFile(path: string): string {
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
