const NO_COMMIT = /^0+$/;

export interface PushedRef {
  localSha: string;
  remoteSha: string | null;
}

export type Git = (...args: string[]) => { ok: boolean; out: string };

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

export function needsDbTests(changed: string[] | null): boolean {
  return (
    changed === null ||
    changed.some((file) => file.endsWith('.sql') || file.endsWith('.db.test.ts'))
  );
}
