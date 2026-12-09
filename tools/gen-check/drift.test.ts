import { describe, expect, it } from 'vitest';
import { driftProblem } from './drift.ts';

describe('the SDK client drift check', () => {
  it('passes when regenerating changed nothing', () => {
    expect(driftProblem({ ok: true, out: '' })).toBe(null);
  });

  it('names the fix when the regenerated client differs from the committed one', () => {
    expect(driftProblem({ ok: true, out: ' M packages/sdk/src/gen/sdk.gen.ts' })).toMatch(
      /stale: run pnpm gen:api/,
    );
  });

  it('fails when git cannot report the folder, instead of reading that as no drift', () => {
    expect(driftProblem({ ok: false, out: '' })).toMatch(/was not checked/);
  });
});
