import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const ROOT = resolve(import.meta.dirname, '../../..');
export const REPO_URL = 'https://github.com/Fredyss/kronaut';
export const DOCS_URL = 'https://docs.kronautai.com';
export const SITE_URL = 'https://kronautai.com';

export function readRepo(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

export function messages(catalog: string): Readonly<Record<string, unknown>> {
  return JSON.parse(readRepo(`packages/i18n/messages/${catalog}/en.json`)) as Record<
    string,
    unknown
  >;
}
