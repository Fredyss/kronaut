import { ApiRequestError } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import { needsApproval, type PostRefusal, postRefusal } from './refusal.ts';

function failure(status: number, code: string, details: readonly string[] = []) {
  const list = details.map((detail) => ({ path: 'body.scheduleLocal', code: detail }));
  return new ApiRequestError(status, { error: { code, message: '', details: list } });
}

describe('post refusals', () => {
  it.each<[unknown, PostRefusal]>([
    [failure(422, 'unprocessable', ['in_past']), 'in_past'],
    [failure(422, 'unprocessable', ['outside_approved_schedule']), 'outside_approved_schedule'],
    [failure(422, 'unprocessable', ['duplicate_risk']), 'duplicate_risk'],
    [failure(403, 'approval_required'), 'approval_required'],
    [failure(409, 'version_conflict'), 'version_conflict'],
    [failure(409, 'conflict'), 'conflict'],
    [failure(422, 'unprocessable', ['text_too_long']), 'invalid'],
    [failure(500, 'internal'), 'other'],
    [new Error('offline'), 'other'],
  ])('reads %o as %s', (error, refusal) => {
    expect(postRefusal(error)).toBe(refusal);
  });

  it('needs an approval when one is missing or the time leaves the approved schedule', () => {
    expect(needsApproval(failure(403, 'approval_required'))).toBe(true);
    expect(needsApproval(failure(422, 'unprocessable', ['outside_approved_schedule']))).toBe(true);
    expect(needsApproval(failure(409, 'conflict'))).toBe(false);
  });
});
