import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFile, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { pino } from 'pino';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { copyNewLines } from './copy.ts';
import { DELETIONS_FILE } from './lines.ts';
import { type DeletionLog, deletionLogIn, type RecordEntry } from './log.ts';
import { logExists, readLog } from './read.ts';

const run = promisify(execFile);

let root: string;
let logged: string[];
let log: DeletionLog;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'kronaut-deletions-'));
  logged = [];
  log = deletionLogIn(root, pino({}, { write: (line: string) => logged.push(line) }));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const entry = () => ({ kind: 'workspace.deleted' as const, workspaceId: randomUUID() });

async function lines(path = log.path): Promise<Record<string, unknown>[]> {
  const text = await readFile(path, 'utf8');
  return text
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line));
}

function failWith(code: string) {
  return async (record: RecordEntry) => {
    await record(entry());
    throw Object.assign(new Error('the commit failed'), { code });
  };
}

describe('the deletion log', () => {
  it('starts with its own id and keeps it', async () => {
    const first = await log.ensure();
    expect(first).toMatchObject({ afterImport: false });
    expect(await log.ensure({ afterImport: true })).toEqual(first);
    expect(await lines()).toEqual([{ log: first?.id, at: expect.any(String) }]);
    expect((await stat(log.path)).mode & 0o007).toBe(0);
  });

  it('says that an import made it', async () => {
    expect(await log.ensure({ afterImport: true })).toMatchObject({ afterImport: true });
    expect(await log.ensure()).toMatchObject({ afterImport: true });
  });

  it('gives two processes that start it at once the same id', async () => {
    const heads = await Promise.all(Array.from({ length: 8 }, () => log.ensure()));
    expect(new Set(heads.map((head) => head?.id)).size).toBe(1);
    expect(await lines()).toHaveLength(1);
  });

  it('writes the entry before the commit and confirms it after', async () => {
    const wanted = entry();
    await log.logged(async (record) => {
      await record(wanted);
      expect((await lines()).at(-1)).toMatchObject(wanted);
    });
    const [, written, confirmation] = await lines();
    expect(confirmation).toMatchObject({ confirms: written?.entry });
    expect((await readLog([log.path])).entries).toMatchObject([{ ...wanted, confirmed: true }]);
  });

  it('refuses the deletion when it cannot be written', async () => {
    await log.ensure();
    await rm(log.path);
    await writeFile(`${root}/plain`, '');
    const broken = deletionLogIn(join(root, 'plain'), pino({ level: 'silent' }));
    let committed = false;
    const action = async (record: RecordEntry) => {
      await record(entry());
      committed = true;
    };
    await expect(broken.logged(action)).rejects.toThrow();
    expect(committed).toBe(false);
  });

  it('writes nothing when the action stops before its entry', async () => {
    await log.ensure();
    await expect(log.logged(() => Promise.reject(new Error('not yours')))).rejects.toThrow();
    expect(await lines()).toHaveLength(1);
  });

  it('drops an entry whose transaction was rolled back', async () => {
    await expect(log.logged(failWith('KR001'))).rejects.toThrow('the commit failed');
    expect((await lines()).at(-1)).toHaveProperty('aborts');
    expect((await readLog([log.path])).entries).toEqual([]);
  });

  it.each(['08006', '57P01', '40003', 'ECONNRESET'])(
    'keeps an entry unconfirmed when %s leaves the commit open',
    async (code) => {
      await expect(log.logged(failWith(code))).rejects.toThrow('the commit failed');
      expect((await readLog([log.path])).entries).toMatchObject([{ confirmed: false }]);
    },
  );

  it('lets the deletion stand when only the confirmation fails', async () => {
    const done = await log.logged(async (record) => {
      await record(entry());
      const text = await readFile(log.path);
      await rm(log.path);
      await writeFile(`${root}/kept`, text);
      await run('mkdir', [log.path]);
      return 'done';
    });
    expect(done).toBe('done');
    expect(logged.join()).toContain('could not be completed');
    expect((await readLog([`${root}/kept`])).entries).toMatchObject([{ confirmed: false }]);
  });

  it('starts a new line after one that a crash cut off', async () => {
    await log.ensure();
    await appendFile(log.path, '{"entry":"0199');
    const wanted = entry();
    await log.logged((record) => record(wanted));
    const read = await readLog([log.path]);
    expect(read.entries).toMatchObject([wanted]);
    expect(read.unreadable).toEqual([{ path: log.path, line: 2 }]);
  });

  it('keeps the lines of two processes apart', async () => {
    const script = `
      import { pino } from 'pino';
      import { deletionLogIn } from ${JSON.stringify(join(import.meta.dirname, 'log.ts'))};
      const log = deletionLogIn(process.argv[1], pino({ level: 'silent' }));
      const workspaceId = process.argv[2];
      for (let i = 0; i < 40; i++) {
        await log.logged((record) => record({ kind: 'workspace.deleted', workspaceId }));
      }`;
    const ids = [randomUUID(), randomUUID()];
    const start = (id: string) =>
      run(process.execPath, ['--input-type=module', '-e', script, root, id], {
        cwd: import.meta.dirname,
      });
    await Promise.all(ids.map(start));
    const { entries, heads, unreadable } = await readLog([log.path]);
    expect(heads).toHaveLength(1);
    expect(unreadable).toEqual([]);
    for (const id of ids) {
      const own = entries.filter((found) => found.workspaceId === id && found.confirmed);
      expect(own).toHaveLength(40);
    }
  });
});

describe('the copy in the backups', () => {
  const copyPath = () => join(root, 'backups.jsonl');

  it('gets only the lines it does not have', async () => {
    await log.logged((record) => record(entry()));
    expect(await copyNewLines(log.path, copyPath())).toBe(3);
    expect(await copyNewLines(log.path, copyPath())).toBe(0);
    await log.logged((record) => record(entry()));
    expect(await copyNewLines(log.path, copyPath())).toBe(2);
    expect(await lines(copyPath())).toEqual(await lines());
  });

  it('keeps everything when the data volume starts a new log', async () => {
    await log.logged((record) => record(entry()));
    await copyNewLines(log.path, copyPath());
    await rm(log.path);
    expect(await copyNewLines(log.path, copyPath())).toBe(0);
    const second = await log.ensure();
    await copyNewLines(log.path, copyPath());
    const read = await readLog([copyPath()]);
    expect(read.entries).toHaveLength(1);
    expect(read.heads.at(-1)).toEqual(second);
  });

  it('leaves a line that is still being written for the next backup', async () => {
    await log.logged((record) => record(entry()));
    await appendFile(log.path, '{"entry":"0199');
    expect(await copyNewLines(log.path, copyPath())).toBe(3);
    expect((await readLog([copyPath()])).unreadable).toEqual([]);
  });

  it('is read together with the live log, each entry once', async () => {
    await log.logged((record) => record(entry()));
    const [head, written] = (await readFile(log.path, 'utf8')).split('\n');
    await writeFile(copyPath(), `${head}\n${written}\n`);
    expect((await readLog([copyPath()])).entries).toMatchObject([{ confirmed: false }]);
    expect((await readLog([copyPath(), log.path])).entries).toMatchObject([{ confirmed: true }]);
  });
});

describe('looking for a log', () => {
  it('tells a missing one from one it may not see', async () => {
    expect(await logExists(join(root, DELETIONS_FILE))).toBe(false);
    await log.ensure();
    expect(await logExists(log.path)).toBe(true);
    await writeFile(`${root}/plain`, '');
    await expect(logExists(join(root, 'plain', DELETIONS_FILE))).rejects.toThrow();
  });
});
