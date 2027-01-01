import {
  copyFile,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  rm,
  stat,
  symlink,
  truncate,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { buffer } from 'node:stream/consumers';
import { setTimeout } from 'node:timers/promises';
import { TEST_SEALING } from '@kronaut/media/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type Archive, createArchive } from './archive.ts';
import { type ExportFiles, exportFilesIn } from './files.ts';
import { zipContent } from './testing/zip.ts';

const EXPORT = '01900000-0000-7000-8000-000000000001';
const RUN = '01900000-0000-4000-8000-000000000002';
const NEVER = new AbortController().signal;

let root: string;
let files: ExportFiles;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-export-files-'));
  files = exportFilesIn(root, TEST_SEALING);
  await files.prepare();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const PART = `${EXPORT}.${RUN}.part`;
const archiveOf = (signal: AbortSignal) =>
  createArchive((zip) => files.write(EXPORT, RUN, zip), signal);

async function made(fill: (archive: Archive) => Promise<void>): Promise<Buffer> {
  const archive = archiveOf(NEVER);
  await fill(archive);
  const bytes = await archive.finish();
  await files.finish(EXPORT, RUN);
  const opened = await files.open(EXPORT);
  if (opened === null) throw new Error('there is no zip');
  expect(opened.bytes).toBe(bytes);
  return await buffer(opened.stream());
}

function text(value: string): Readable {
  return Readable.from([Buffer.from(value)]);
}

describe('exportFilesIn', () => {
  it('keeps the folder and the file to the server user', async () => {
    await made((archive) => archive.add('a.json', text('[]'), { compress: true }));
    expect((await stat(join(root, 'exports'))).mode & 0o777).toBe(0o700);
    expect((await stat(join(root, 'exports', `${EXPORT}.zip`))).mode & 0o777).toBe(0o600);
  });

  it('has no zip that doesn’t open any more', async () => {
    await made((archive) => archive.add('a.json', text('[]'), { compress: true }));
    await truncate(join(root, 'exports', `${EXPORT}.zip`), 60);
    expect(await files.open(EXPORT)).toBeNull();
  });

  it.each(['../../etc/passwd', '', `${EXPORT}/..`, EXPORT.toUpperCase().replace('0', 'G')])(
    'makes no path of the id %j',
    async (id) => {
      await expect(files.write(id, RUN, text('x'))).rejects.toThrow(TypeError);
      await expect(files.write(EXPORT, id, text('x'))).rejects.toThrow(TypeError);
      await expect(files.open(id)).rejects.toThrow(TypeError);
      await expect(files.remove({ exportId: id, runId: null })).rejects.toThrow(TypeError);
    },
  );

  it('lists only its own kinds of files', async () => {
    await writeFile(join(root, 'exports', 'notes.txt'), 'x');
    await writeFile(join(root, 'exports', `${EXPORT}.zip`), 'x');
    await writeFile(join(root, 'exports', PART), 'x');
    expect((await files.list()).sort((a, b) => a.name.length - b.name.length)).toEqual([
      { name: `${EXPORT}.zip`, exportId: EXPORT, runId: null },
      { name: `${EXPORT}.${RUN}.part`, exportId: EXPORT, runId: RUN },
    ]);
  });

  it('keeps the file sealed, and opens it only as the export it was made for', async () => {
    const secret = 'every address of the team';
    await made((archive) => archive.add('a.txt', text(secret), { compress: false, size: 25 }));
    const path = join(root, 'exports', `${EXPORT}.zip`);
    expect((await readFile(path)).includes(secret)).toBe(false);
    const other = EXPORT.replace(/1$/, '2');
    await copyFile(path, join(root, 'exports', `${other}.zip`));
    expect(await files.open(other)).toBeNull();
  });

  it('has no files before the folder exists', async () => {
    const empty = exportFilesIn(join(root, 'nowhere'), TEST_SEALING);
    expect(await empty.list()).toEqual([]);
    expect(await empty.open(EXPORT)).toBeNull();
  });

  it('does not follow a link in place of the zip', async () => {
    await writeFile(join(root, 'secret'), 'secret');
    await symlink(join(root, 'secret'), join(root, 'exports', `${EXPORT}.zip`));
    await expect(files.open(EXPORT)).rejects.toThrow('ELOOP');
  });

  it.each([0, 1])('closes the file of a download that stops after %i chunks', async (chunks) => {
    await writeFile(join(root, 'exports', `${EXPORT}.zip`), Buffer.alloc(300_000));
    const zip = await files.open(EXPORT);
    const reader = zip?.stream().getReader();
    for (let i = 0; i < chunks; i++) await reader?.read();
    await reader?.cancel();
    await vi.waitFor(async () => {
      const open = await openPaths();
      expect(open.filter((path) => path.startsWith(root))).toEqual([]);
    });
  });
});

async function openPaths(): Promise<string[]> {
  const fds = await readdir('/proc/self/fd').catch(() => []);
  return await Promise.all(fds.map((fd) => readlink(`/proc/self/fd/${fd}`).catch(() => '')));
}

describe('createArchive', () => {
  it('stores media and deflates data', async () => {
    const data = 'a'.repeat(10_000);
    const zip = await made(async (archive) => {
      await archive.add('data.json', text(data), { compress: true });
      await archive.add('media/ľ.png', text(data), { compress: false, size: data.length });
    });
    const content = zipContent(zip);
    expect(content.names).toEqual(['data.json', 'media/ľ.png']);
    expect(content.bytes('data.json').toString()).toBe(data);
    expect(content.bytes('media/ľ.png').toString()).toBe(data);
    expect(zip.length).toBeGreaterThan(data.length);
    expect(zip.length).toBeLessThan(data.length * 1.2);
  });

  it('fails when a source fails, and leaves nothing running', async () => {
    const archive = archiveOf(NEVER);
    const source = new Readable({
      read() {
        this.destroy(new Error('disk gone'));
      },
    });
    await expect(archive.add('a', source, { compress: true })).rejects.toThrow('disk gone');
    await archive.abandon();
  });

  it('fails when a file is shorter than its size said', async () => {
    const archive = archiveOf(NEVER);
    const wrong = async () => {
      await archive.add('a', text('abc'), { compress: false, size: 5 });
      await archive.finish();
    };
    await expect(wrong()).rejects.toThrow();
    await archive.abandon();
  });

  it('stops in the middle of a file when the signal says so', async () => {
    const stop = new AbortController();
    const archive = archiveOf(stop.signal);
    const source = new Readable({ read() {} });
    source.push('part');
    const adding = archive.add('a', source, { compress: true });
    await setTimeout(20);
    stop.abort();
    await expect(adding).rejects.toThrow('aborted');
    expect(source.destroyed).toBe(true);
    await archive.abandon();
  });

  it('never writes over a file', async () => {
    const path = join(root, 'exports', PART);
    await writeFile(path, 'first');
    const archive = archiveOf(NEVER);
    const adding = archive.add('a', text('second'), { compress: true });
    await expect(adding.then(() => archive.finish())).rejects.toThrow('EEXIST');
    expect(await readFile(path, 'utf8')).toBe('first');
  });
});
