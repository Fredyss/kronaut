export const GEN_DIR = 'packages/sdk/src/gen';

export function driftProblem(status: { ok: boolean; out: string }): string | null {
  if (!status.ok)
    return `git could not report the state of ${GEN_DIR}, so the SDK client was not checked.`;
  if (status.out !== '') return `${GEN_DIR} is stale: run pnpm gen:api and commit the output.`;
  return null;
}
