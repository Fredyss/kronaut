import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { expect, it } from 'vitest';
import { POSTGRES_IMAGE } from './testing.ts';

const DIR = '/var/run/postgresql';

// The app mounts the broker's socket volume read-only (ADR-0095). Postgres stands in for the broker here: what counts is
// that connecting to a Unix socket needs no write to its volume, and that such a mount can't replace the socket.
it('connects through a socket on a read-only volume, and cannot remove or add one there', async () => {
  const volume = `kronaut-socket-${randomUUID()}`;
  const mount = { source: volume, target: DIR };
  const listening = await new PostgreSqlContainer(POSTGRES_IMAGE).withBindMounts([mount]).start();
  try {
    const caller = await new PostgreSqlContainer(POSTGRES_IMAGE)
      .withBindMounts([{ ...mount, target: '/shared', mode: 'ro' }])
      .start();
    try {
      const as = ['-U', listening.getUsername(), '-d', listening.getDatabase()];
      const query = await caller.exec(['psql', '-h', '/shared', ...as, '-Atc', 'select 6 * 7']);
      expect(query).toMatchObject({ exitCode: 0, stdout: '42\n' });
      const remove = await caller.exec(['rm', '/shared/.s.PGSQL.5432']);
      expect(remove.exitCode).not.toBe(0);
      expect(remove.output).toContain('Read-only file system');
      expect((await caller.exec(['touch', '/shared/x'])).exitCode).not.toBe(0);
    } finally {
      await caller.stop();
    }
  } finally {
    await listening.stop();
    execFileSync('docker', ['volume', 'rm', volume]);
  }
});
