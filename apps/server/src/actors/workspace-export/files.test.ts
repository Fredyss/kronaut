import {
  mkdtemp,
  readdir,
  readFile,
  readlink,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { setTimeout } from 'node:timers/promises';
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
  files = exportFilesIn(root);
  await files.prepare();
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function made(fill: (archive: Archive) => Promise<void>): Promise<Buffer> {
  const path = files.partPath(EXPORT, RUN);
  const archive = createArchive(path, NEVER);
  await fill(archive);
  const bytes = await archive.finish();
  const zip = await readFile(path);
  expect(zip.length).toBe(bytes);
  return zip;
}

function text(value: string): Readable {
  return Readable.from([Buffer.from(value)]);
}

describe('exportFilesIn', () => {
  it('keeps the folder and the file to the server user', async () => {
    await made((archive) => archive.add('a.json', text('[]'), { compress: true }));
    expect((await stat(join(root, 'exports'))).mode & 0o777).toBe(0o700);
    expect((await stat(files.partPath(EXPORT, RUN))).mode & 0o777).toBe(0o600);
  });

  it.each(['../../etc/passwd', '', `${EXPORT}/..`, EXPORT.toUpperCase().replace('0', 'G')])(
    'makes no path of the id %j',
    async (id) => {
      expect(() => files.partPath(id, RUN)).toThrow(TypeError);
      expect(() => files.partPath(EXPORT, id)).toThrow(TypeError);
      await expect(files.open(id)).rejects.toThrow(TypeError);
      await expect(files.remove({ exportId: id, runId: null })).rejects.toThrow(TypeError);
    },
  );

  it('lists only its own kinds of files', async () => {
    await writeFile(join(root, 'exports', 'notes.txt'), 'x');
    await writeFile(join(root, 'exports', `${EXPORT}.zip`), 'x');
    await writeFile(join(root, 'exports', `${EXPORT}.${RUN}.part`), 'x');
    expect((await files.list()).sort((a, b) => a.name.length - b.name.length)).toEqual([
      { name: `${EXPORT}.zip`, exportId: EXPORT, runId: null },
      { name: `${EXPORT}.${RUN}.part`, exportId: EXPORT, runId: RUN },
    ]);
  });

  it('has no files before the folder exists', async () => {
    const empty = exportFilesIn(join(root, 'nowhere'));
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
    const archive = createArchive(files.partPath(EXPORT, RUN), NEVER);
    const source = new Readable({
      read() {
        this.destroy(new Error('disk gone'));
      },
    });
    await expect(archive.add('a', source, { compress: true })).rejects.toThrow('disk gone');
    await archive.abandon();
  });

  it('fails when a file is shorter than its size said', async () => {
    const archive = createArchive(files.partPath(EXPORT, RUN), NEVER);
    const wrong = async () => {
      await archive.add('a', text('abc'), { compress: false, size: 5 });
      await archive.finish();
    };
    await expect(wrong()).rejects.toThrow();
    await archive.abandon();
  });

  it('stops in the middle of a file when the signal says so', async () => {
    const stop = new AbortController();
    const archive = createArchive(files.partPath(EXPORT, RUN), stop.signal);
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
    const path = files.partPath(EXPORT, RUN);
    await writeFile(path, 'first');
    const archive = createArchive(path, NEVER);
    const adding = archive.add('a', text('second'), { compress: true });
    await expect(adding.then(() => archive.finish())).rejects.toThrow('EEXIST');
    expect(await readFile(path, 'utf8')).toBe('first');
  });
});
