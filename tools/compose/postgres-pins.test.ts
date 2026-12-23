import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const ROOT = join(import.meta.dirname, '..', '..');

interface Services {
  readonly services?: Readonly<Record<string, { readonly image?: string }>>;
}

interface Workflow {
  readonly jobs: Readonly<Record<string, Services>>;
}

function read(path: string): string {
  return readFileSync(join(ROOT, path), 'utf8');
}

function testImage(): string | undefined {
  return /POSTGRES_IMAGE =\s*'([^']+)'/.exec(read('packages/db/src/testing.ts'))?.[1];
}

describe('the Postgres image', () => {
  it('has one pin in the self-hosted stack, the database tests and the CI schema job', () => {
    const compose = parse(read('infra/compose/compose.yaml')) as Services;
    const ci = parse(read('.github/workflows/ci.yml')) as Workflow;
    const pin = compose.services?.postgres?.image;

    expect(pin).toMatch(/^postgres:[\w.-]+@sha256:[0-9a-f]{64}$/);
    expect({
      'packages/db/src/testing.ts': testImage(),
      '.github/workflows/ci.yml': ci.jobs.schema?.services?.postgres?.image,
    }).toEqual({
      'packages/db/src/testing.ts': pin,
      '.github/workflows/ci.yml': pin,
    });
  });
});
