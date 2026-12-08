import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import {
  discardedScopedReads,
  SCOPED_READ_EXCEPTIONS,
  type ScopedReadException,
} from './scoped-reads.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('scoped reads in the server', () => {
  const sources = serverSources(ROOT);

  it('uses or lists every workspace-wide read whose decision it discards', () => {
    expect(discardedScopedReads(sources)).toEqual([]);
  });

  it.each([...SCOPED_READ_EXCEPTIONS])('still needs the exception for %s', (file, rule) => {
    const found = discardedScopedReads(new Map([[file, sources.get(file) ?? '']]), new Map());
    expect(found).toHaveLength(rule.calls.length);
  });
});

describe('the scoped-read rule', () => {
  const file = 'apps/server/src/posts/a.ts';

  it('flags a discarded read on the workspace alone, on one line or several', () => {
    const source = [
      "  ctx.authorize('posts:read', { workspaceId });",
      "  await ctx.authorize('channels:read', {",
      '    workspaceId: ref.workspaceId,',
      '  });',
    ].join('\n');
    expect(discardedScopedReads(new Map([[file, source]]))).toEqual([`${file}:1`, `${file}:2`]);
  });

  it('passes a used decision, a narrowed resource, a write and a test file', () => {
    const source = [
      "  const decision = ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId, postId, units });",
      "  ctx.authorize('channels:read', { workspaceId, units: [unit] });",
      "  ctx.authorize('posts:draft', { workspaceId });",
    ].join('\n');
    const sources = new Map([
      [file, source],
      ['apps/server/src/posts/a.test.ts', "ctx.authorize('posts:read', { workspaceId });"],
    ]);
    expect(discardedScopedReads(sources)).toEqual([]);
  });

  it('flags a second discarded read in an excepted file', () => {
    const rule: ScopedReadException = {
      reason: 'r',
      calls: ["ctx.authorize('posts:read', { workspaceId });"],
    };
    const source = [
      "  ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId });",
    ].join('\n');
    const found = discardedScopedReads(new Map([[file, source]]), new Map([[file, rule]]));
    expect(found).toEqual([`${file}:2`]);
  });
});
