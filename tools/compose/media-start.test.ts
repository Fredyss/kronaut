import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SCRIPT = resolve(import.meta.dirname, '../../infra/compose/media/start.sh');

let bin: string;

function start(url: string) {
  return spawnSync('sh', [SCRIPT, 'validate'], {
    encoding: 'utf8',
    env: { PATH: `${bin}:${process.env.PATH ?? ''}`, KRONAUT_MEDIA_URL: url },
  });
}

beforeAll(() => {
  bin = mkdtempSync(join(tmpdir(), 'media-start-'));
  writeFileSync(join(bin, 'caddy'), '#!/bin/sh\necho "$MEDIA_HOST $1"\n');
  chmodSync(join(bin, 'caddy'), 0o755);
});

afterAll(() => {
  rmSync(bin, { recursive: true, force: true });
});

describe('the start script of media-tls', () => {
  it.each(['https://media.example.com', 'https://media.example.com/'])(
    'hands Caddy the bare host of %s',
    (url) => {
      expect(start(url)).toMatchObject({ status: 0, stdout: 'media.example.com validate\n' });
    },
  );

  it.each([
    'http://media.example.com',
    'https://media.example.com:8444',
    'https://media.example.com/files',
    'https://a.example.com, b.example.com',
    'https://{$HOME}',
    'media.example.com',
    'https://',
    'https://203.0.113.5',
    'https://-a.example.com',
    'https://media..example.com',
    'https://media.example.com-',
    'https://...',
    'https://media',
    '',
  ])('refuses %j', (url) => {
    const { status, stdout, stderr } = start(url);
    expect(status).toBe(1);
    expect(stdout).toBe('');
    expect(stderr).toContain('KRONAUT_MEDIA_URL must be');
  });
});
