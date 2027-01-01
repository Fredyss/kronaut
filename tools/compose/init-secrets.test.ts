import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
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

function said(...args: string[]): string {
  return execFileSync('sh', [join(root, 'infra/compose/init-secrets.sh'), ...args], {
    encoding: 'utf8',
    env: { PATH: `${join(root, 'bin')}:${process.env.PATH ?? ''}`, DOCKER_LOG: join(root, 'log') },
  });
}

function run(...args: string[]): string[] {
  said(...args);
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

  it.each([
    ['postgres_password', '.new'],
    ['media_keys/1', 'media_keys/.new'],
  ])('leaves no part of a secret on a full disk, and says so: %s', (name, unfinished) => {
    stub('uname', 'echo Darwin');
    mkdirSync(join(root, 'secrets/media_keys'), { recursive: true });
    symlinkSync('/dev/full', join(root, 'secrets', unfinished));
    expect(() => said()).toThrow(`error: cannot write ${name}. Is the disk full?`);
    expect(existsSync(join(root, 'secrets', name))).toBe(false);
    run();
    expect(secret(name)).not.toBe('');
  });

  describe('the media keys', () => {
    const keys = (): Record<string, string> => {
      const dir = join(root, 'secrets/media_keys');
      return Object.fromEntries(
        readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), 'utf8')]),
      );
    };

    it('makes the first one once, and a new version beside it only when asked', () => {
      stub('uname', 'echo Darwin');
      run();
      const first = keys();
      expect(Object.keys(first)).toEqual(['1']);
      expect(first['1']).toMatch(/^[A-Za-z0-9+/]{43}\n$/);
      run();
      expect(keys()).toEqual(first);
      run('--new-media-key');
      const both = keys();
      expect(Object.keys(both)).toEqual(['1', '2']);
      expect(both['1']).toBe(first['1']);
      expect(both['2']).not.toBe(first['1']);
    });

    it('counts versions as numbers and goes on after the highest', () => {
      stub('uname', 'echo Darwin');
      run();
      const dir = join(root, 'secrets/media_keys');
      writeFileSync(join(dir, '9'), 'x\n');
      writeFileSync(join(dir, '10'), 'x\n');
      writeFileSync(join(dir, 'notes'), 'x\n');
      run('--new-media-key');
      expect(Object.keys(keys()).toSorted()).toEqual(['1', '10', '11', '9', 'notes']);
    });

    it('goes to another directory together with the rest', () => {
      stub('uname', 'echo Darwin');
      run('--new-media-key', join(root, 'elsewhere'));
      expect(readdirSync(join(root, 'elsewhere/media_keys'))).toEqual(['1']);
      expect(existsSync(join(root, 'secrets'))).toBe(false);
    });

    it('never puts the key among the arguments of a program', () => {
      stub(
        'docker',
        'echo "$*" >> "$DOCKER_LOG"; case "$*" in *media_keys*) { cat; echo; } >> "$DOCKER_LOG" ;; esac',
      );
      const calls = run().join('\n');
      const key = /^[A-Za-z0-9+/]{43}$/m.exec(calls)?.[0] ?? 'none';
      expect(calls.split(key)).toHaveLength(2);
      expect(calls).toContain(`-i --network none -v ${join(root, 'secrets/media_keys')}:/k`);
    });

    it('asks for a new copy of the secrets after each new key, and only then', () => {
      stub('uname', 'echo Darwin');
      const reminder = 'Copy the secrets to the safe place again';
      expect(said()).toContain(reminder);
      expect(said()).not.toContain(reminder);
      expect(said('--new-media-key')).toContain(reminder);
    });

    // Runs the script that the container would get, on the folder itself.
    const IN_PLACE = `
case "$*" in *":/s "*) ;; *) cat > /dev/null; exit ;; esac
while [ "$1" != -v ]; do shift; done
folder=\${2%:/s}
while [ "$1" != -c ]; do shift; done
script=$(printf '%s' "$2" | sed "s#cd /s#cd '$folder'#")
shift 2
sh -eu -c "$script" "$@"`;

    it('gives the whole folder to the Kronaut user on Linux, also beside an empty folder', () => {
      stub('uname', 'echo Darwin');
      run();
      mkdirSync(join(root, 'secrets/empty'));
      stub('uname', 'echo Linux');
      stub('docker', IN_PLACE);
      stub('chown', 'echo "$*" >> "$DOCKER_LOG"');
      const owners = run();
      expect(owners).toContain('-R 65532:65532 media_keys');
      expect(owners).toContain('70:70 postgres_password');
      const mode = (name: string) => statSync(join(root, 'secrets', name)).mode & 0o777;
      expect([mode('media_keys'), mode('empty'), mode('kek_1')]).toEqual([0o500, 0o500, 0o400]);
      chmodSync(join(root, 'secrets/media_keys'), 0o700);
      expect(mode('media_keys/1')).toBe(0o400);
    });

    it('refuses an option it does not know, before it makes anything', () => {
      expect(() => run('--new-key')).toThrow(/unknown option --new-key/);
      expect(existsSync(join(root, 'secrets'))).toBe(false);
    });
  });

  it.each(BROKER_FILES)('stops when only %s is missing', (missing) => {
    stub('uname', 'echo Darwin');
    run();
    rmSync(join(root, 'secrets', missing), { force: true });
    expect(() => run()).toThrow(/must be created together/);
    expect(existsSync(join(root, 'secrets', missing))).toBe(false);
  });
});
