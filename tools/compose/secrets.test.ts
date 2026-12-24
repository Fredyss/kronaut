import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { parse } from 'yaml';

const COMPOSE = resolve(import.meta.dirname, '../../infra/compose');
const ADDED_BY_HAND = ['cloudflared_token'];

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'compose-secrets-'));
  writeFileSync(join(root, 'uname'), '#!/bin/sh\necho Darwin\n', { mode: 0o755 });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function secretFiles(file: string): string[] {
  const { secrets } = parse(readFileSync(join(COMPOSE, file), 'utf8')) as {
    secrets: Record<string, { file: string }>;
  };
  return Object.values(secrets).map((secret) => secret.file.split('/').at(-1) ?? '');
}

function created(): string[] {
  const dir = join(root, 'secrets');
  execFileSync('sh', [join(COMPOSE, 'init-secrets.sh'), dir], {
    env: { PATH: `${root}:${process.env.PATH ?? ''}` },
  });
  return readdirSync(dir);
}

it('names no secret file in compose.yaml that a server without the assistant lacks', () => {
  expect(secretFiles('compose.yaml').toSorted()).toEqual(
    [...created(), ...ADDED_BY_HAND].toSorted(),
  );
});

it("keeps the AI company's key in the file only an operator who wants the assistant adds", () => {
  expect(secretFiles('compose.assistant.yaml')).toEqual(['ai_api_key']);
  expect(created()).not.toContain('ai_api_key');
});
