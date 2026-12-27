import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = resolve(import.meta.dirname, '../../infra/compose/init-secrets.sh');

let root: string;

function stub(name: string, body: string): void {
  const file = join(root, 'bin', name);
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
}

function run(...args: string[]): string[] {
  execFileSync('sh', [join(root, 'infra/compose/init-secrets.sh'), ...args], {
    env: { PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}`, DOCKER_LOG: join(root, 'log') },
  });
  const log = join(root, 'log');
  return existsSync(log) ? readFileSync(log, 'utf8').split('\n') : [];
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'init-secrets-'));
  mkdirSync(join(root, 'bin'));
  mkdirSync(join(root, 'infra/compose'), { recursive: true });
  copyFileSync(SCRIPT, join(root, 'infra/compose/init-secrets.sh'));
  stub('docker', 'echo "$*" >> "$DOCKER_LOG"');
  stub('uname', 'echo Linux');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('init-secrets.sh', () => {
  it('creates a readable backup dir and gives it to the Kronaut user on Linux', () => {
    const calls = run();
    const backups = join(root, 'data/backups');
    expect(statSync(backups).mode & 0o777).toBe(0o755);
    expect(
      calls.filter((c) => c.includes(`${backups}:/b`) && c.includes('65532:65532')),
    ).toHaveLength(1);
  });

  it('prepares the backup dir when the secrets go to another directory', () => {
    const calls = run(join(root, 'elsewhere'));
    const backups = join(root, 'data/backups');
    expect(existsSync(join(root, 'secrets'))).toBe(false);
    expect(
      calls.filter((c) => c.includes(`${backups}:/b`) && c.includes('65532:65532')),
    ).toHaveLength(1);
  });

  it('leaves the backup dir alone on macOS', () => {
    stub('uname', 'echo Darwin');
    expect(run()).toEqual([]);
    expect(existsSync(join(root, 'data'))).toBe(false);
  });

  const secret = (name: string): string => readFileSync(join(root, 'secrets', name), 'utf8').trim();
  const BROKER_FILES = ['postgres_broker_password', 'broker_login_password', 'broker_database_url'];

  it('makes the three broker files from one password', () => {
    stub('uname', 'echo Darwin');
    run();
    const password = secret('postgres_broker_password');
    expect(password).toMatch(/^[0-9a-f]{64}$/);
    expect(secret('broker_login_password')).toBe(password);
    expect(secret('broker_database_url')).toBe(
      `postgres://kronaut_broker_login:${password}@postgres:5432/kronaut`,
    );
    expect(secret('postgres_app_password')).not.toBe(password);
  });

  it('adds only the broker files to an instance that has the others', () => {
    stub('uname', 'echo Darwin');
    run();
    const kept = ['migration_database_url', 'database_url', 'operator_database_url', 'kek_1'];
    const before = kept.map(secret);
    for (const file of BROKER_FILES) rmSync(join(root, 'secrets', file), { force: true });
    run();
    expect(kept.map(secret)).toEqual(before);
    expect(BROKER_FILES.every((file) => existsSync(join(root, 'secrets', file)))).toBe(true);
    const made = BROKER_FILES.map(secret);
    run();
    expect(BROKER_FILES.map(secret)).toEqual(made);
  });

  it.each(BROKER_FILES)('stops when only %s is missing', (missing) => {
    stub('uname', 'echo Darwin');
    run();
    rmSync(join(root, 'secrets', missing), { force: true });
    expect(() => run()).toThrow(/must be created together/);
    expect(existsSync(join(root, 'secrets', missing))).toBe(false);
  });
});
