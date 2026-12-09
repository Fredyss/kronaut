const NO_COMMIT = /^0+$/;

export interface PushedRef {
  localSha: string;
  remoteSha: string | null;
}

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

export function needsDbTests(changedFiles: string[]): boolean {
  return changedFiles.some((file) => file.endsWith('.sql') || file.endsWith('.db.test.ts'));
}
