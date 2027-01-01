import { mkdir, mkdtemp, readdir, rm, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, onTestFinished, vi } from 'vitest';
import { backupCommand } from './backup-command.ts';

it.each([
  ['clears old leftovers', 0, []],
  ['leaves those of a backup that may be on', Date.now() / 1000, ['.new-a']],
])('at its start the schedule %s', async (_what, changed, left) => {
  const dir = await mkdtemp(join(tmpdir(), 'kronaut-schedule-'));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  onTestFinished(() => void vi.unstubAllEnvs());
  vi.stubEnv('KRONAUT_BACKUP_RECIPIENT', undefined);
  const unfinished = join(dir, 'media-copies', '.new-a');
  await mkdir(unfinished, { recursive: true });
  await utimes(unfinished, changed, changed);
  let stop = () => {};
  const once = vi.spyOn(process, 'once').mockImplementation((event, listener) => {
    if (event === 'SIGTERM') stop = listener as () => void;
    return process;
  });
  onTestFinished(() => once.mockRestore());
  const running = backupCommand(['schedule', '--dir', dir]);
  await vi.waitFor(async () => expect(await readdir(dir)).toContain('last-backup.json'));
  stop();
  await running;
  expect(await readdir(join(dir, 'media-copies'))).toEqual(left);
});
