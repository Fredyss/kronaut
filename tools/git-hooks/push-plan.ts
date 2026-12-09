const NO_COMMIT = /^0+$/;

export interface PushedRef {
  localSha: string;
  remoteSha: string | null;
}

export type Git = (...args: string[]) => { ok: boolean; out: string };

export type DirHasDbTests = (dir: string) => boolean;

export interface Runner {
  git: Git;
  dirHasDbTests: DirHasDbTests;
  passes: (command: string, args: string[]) => boolean;
}

export interface Verdict {
  push: boolean;
  note: string | null;
}

export const NOTES = {
  noHead: 'git could not name the checked-out commit, so nothing was checked or pushed.',
  notPushed: 'the checked-out commit is not being pushed; nothing to check here.',
  dirtyTree:
    'the gate reads the working tree, and git reports changed or untracked files there, or could not say. Commit, stash or ignore them first.',
  gateFailed: '`pnpm gate` failed, so nothing was pushed. Fix what it reports and push again.',
  dbNotRun:
    'this push changes database code or a db test, or its range is unknown, and Docker is not reachable: `pnpm test:db` did NOT run.',
  dbFailed: '`pnpm test:db` failed, so nothing was pushed.',
};

export function parseRefs(stdin: string): PushedRef[] {
  return stdin
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length === 4)
    .map(([, localSha = '', , remoteSha = '']) => ({
      localSha,
      remoteSha: NO_COMMIT.test(remoteSha) ? null : remoteSha,
    }))
    .filter((ref) => !NO_COMMIT.test(ref.localSha));
}

export function headPush(refs: PushedRef[], head: string): PushedRef | undefined {
  return refs.find((ref) => ref.localSha === head);
}

export function treeIsClean(git: Git): boolean {
  const status = git('status', '--porcelain', '--untracked-files=normal');
  return status.ok && status.out === '';
}

function diff(git: Git, from: string, to: string): string[] | null {
  const result = git('diff', '--name-only', from, to);
  return result.ok ? result.out.split('\n').filter(Boolean) : null;
}

export function changedFiles(push: PushedRef, remote: string, git: Git): string[] | null {
  const sinceRemote = push.remoteSha === null ? null : diff(git, push.remoteSha, push.localSha);
  if (sinceRemote !== null) return sinceRemote;
  const base = git('merge-base', `${remote}/main`, push.localSha);
  return base.ok && base.out !== '' ? diff(git, base.out, push.localSha) : null;
}

function touchesDb(file: string, dirHasDbTests: DirHasDbTests): boolean {
  if (file.endsWith('.sql') || file.startsWith('packages/db/')) return true;
  return file.endsWith('.ts') && dirHasDbTests(file.slice(0, file.lastIndexOf('/') + 1));
}

export function needsDbTests(changed: string[] | null, dirHasDbTests: DirHasDbTests): boolean {
  return changed === null || changed.some((file) => touchesDb(file, dirHasDbTests));
}

export function judgePush(stdin: string, remote: string, runner: Runner): Verdict {
  const { git, passes, dirHasDbTests } = runner;
  const head = git('rev-parse', 'HEAD');
  if (!head.ok || head.out === '') return { push: false, note: NOTES.noHead };
  const push = headPush(parseRefs(stdin), head.out);
  if (push === undefined) return { push: true, note: NOTES.notPushed };
  if (!treeIsClean(git)) return { push: false, note: NOTES.dirtyTree };
  if (!passes('pnpm', ['gate'])) return { push: false, note: NOTES.gateFailed };
  if (!needsDbTests(changedFiles(push, remote, git), dirHasDbTests)) {
    return { push: true, note: null };
  }
  if (!passes('docker', ['info', '--format', '{{.ID}}'])) {
    return { push: true, note: NOTES.dbNotRun };
  }
  return passes('pnpm', ['test:db'])
    ? { push: true, note: null }
    : { push: false, note: NOTES.dbFailed };
}
