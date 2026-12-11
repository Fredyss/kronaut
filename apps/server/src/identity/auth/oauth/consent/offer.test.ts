import { GRANTABLE_SCOPES, NEVER_GRANTABLE_ACTIONS } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { checkedScopes, offeredScopes } from './offer.ts';

describe('consent scopes', () => {
  it('offers every grantable scope to an owner and never a never-grantable one', () => {
    const offered = offeredScopes('owner');
    expect(offered).toEqual([...GRANTABLE_SCOPES]);
    for (const action of NEVER_GRANTABLE_ACTIONS) expect(offered).not.toContain(action);
  });

  it('offers only what the role itself may do', () => {
    expect(offeredScopes('viewer')).not.toContain('posts:draft');
    expect(offeredScopes('viewer')).toContain('posts:read');
  });

  it('pre-checks posts:read and the whole safe set when nothing is requested', () => {
    const offered = offeredScopes('owner');
    for (const scope of [undefined, '', '   ']) {
      expect(checkedScopes(offered, scope)).toEqual(['posts:read', 'posts:draft', 'posts:submit']);
    }
  });

  it('pre-checks at most the safe set when every scope is requested', () => {
    const offered = offeredScopes('owner');
    expect(checkedScopes(offered, GRANTABLE_SCOPES.join(' '))).toEqual([
      'posts:read',
      'posts:draft',
      'posts:submit',
    ]);
  });

  it('pre-checks only posts:read for a client asking only for it, or for unknown scopes', () => {
    const offered = offeredScopes('owner');
    expect(checkedScopes(offered, 'posts:read')).toEqual(['posts:read']);
    expect(checkedScopes(offered, 'grants:manage posts:schedule')).toEqual(['posts:read']);
  });

  it('pre-checks the requested part of the safe set', () => {
    const offered = offeredScopes('owner');
    expect(checkedScopes(offered, 'posts:submit  media:write')).toEqual([
      'posts:read',
      'posts:submit',
    ]);
  });

  it('never pre-checks a scope the role is not offered', () => {
    expect(checkedScopes(['posts:read'], 'posts:draft')).toEqual(['posts:read']);
  });
});
