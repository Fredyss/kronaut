import { describe, expect, it } from 'vitest';
import { narrowed } from './read-scope.ts';

const workspaceId = 'w';
const unit = { brandId: 'b' };

describe('narrowed', () => {
  it('keeps a resource that names a unit or a post, and drops a workspace-only one', () => {
    expect(narrowed({ workspaceId, units: [unit] })).toEqual({ workspaceId, units: [unit] });
    expect(narrowed({ workspaceId, postId: 'p', units: [] })).toEqual({
      workspaceId,
      postId: 'p',
      units: [],
    });
    expect(narrowed({ workspaceId, units: [] })).toBeNull();
    expect(narrowed({ workspaceId })).toBeNull();
  });
});
