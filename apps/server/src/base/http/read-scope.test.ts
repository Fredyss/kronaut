import type { Action } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import type { OwnerActing } from '../../flow/posts/owner/owner.ts';
import { narrowed } from './read-scope.ts';
import type { RequestContext } from './request.ts';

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

describe('the read types', () => {
  it('refuse a workspace-only read through every route-side authorize', () => {
    const accepts = (_: () => void) => true;
    const ctx = {} as RequestContext;
    const acting = {} as OwnerActing;
    const w = { workspaceId };
    // @ts-expect-error a read needs a post or a unit
    accepts(() => ctx.authorize('posts:read', w));
    // @ts-expect-error a union that holds a read is treated as a read
    accepts(() => ctx.authorize('posts:read' as Action, w));
    // @ts-expect-error the owner's decide is narrowed the same way
    accepts(() => acting.decide('posts:read', w, 'exempt'));
    expect(accepts(() => ctx.authorize('posts:draft', w))).toBe(true);
  });
});
