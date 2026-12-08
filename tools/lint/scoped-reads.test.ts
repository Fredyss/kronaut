import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import {
  discardedScopedReads,
  readScopesIn,
  SCOPED_READ_EXCEPTIONS,
  type ScopedReadException,
} from './scoped-reads.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const SCOPES = readScopesIn(readFileSync(join(ROOT, 'packages/core/src/actions.ts'), 'utf8'));
const FILE = 'apps/server/src/posts/a.ts';

function flagged(lines: readonly string[], exceptions = new Map<string, ScopedReadException>()) {
  return discardedScopedReads(new Map([[FILE, lines.join('\n')]]), SCOPES, exceptions);
}

describe('scoped reads in the server', () => {
  const sources = serverSources(ROOT);

  it('reads the read scopes from the core actions', () => {
    expect(SCOPES.has('posts:read')).toBe(true);
    expect(SCOPES.has('channels:read')).toBe(true);
    expect(SCOPES.has('instance:read')).toBe(false);
  });

  it('uses or lists every read whose decision it discards', () => {
    expect(discardedScopedReads(sources, SCOPES)).toEqual([]);
  });

  it.each([...SCOPED_READ_EXCEPTIONS])('still needs the exception for %s', (file, rule) => {
    const source = sources.get(file) ?? '';
    const found = discardedScopedReads(new Map([[file, source]]), SCOPES, new Map());
    expect(found).toHaveLength(rule.calls.length);
  });
});

describe('the scoped-read rule', () => {
  it('flags every discarded read that could be scoped', () => {
    const lines = [
      "  ctx.authorize('posts:read', { workspaceId });",
      "  await acting.authorize('channels:read', {",
      '    workspaceId: ref.workspaceId,',
      '  });',
      "  ctx.authorize('posts:read', resource);",
      "  ctx.authorize('posts:read', { workspaceId, units: [] });",
      "  ctx.authorize('posts:read', { workspaceId, units });",
      "  ctx.authorize('posts:read', { workspaceId }, { approval: 'exempt' });",
      "  void ctx.authorize('posts:read', { workspaceId });",
      "  if (x) ctx.authorize('posts:read', { workspaceId });",
      "  else ctx.authorize('posts:read', workspaceOnly(id));",
      "  ctx.authorize('posts:read', { workspaceId, postId: undefined });",
      '  // why',
      "  ctx.authorize('posts:read', { workspaceId });",
      "  /* why */ ctx.authorize('posts:read', { workspaceId });",
      "  case 'a': ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId, units: [...units] });",
      "  ctx.authorize('posts:read', { workspaceId /* postId */ });",
      "  ctx.authorize('posts:read', { workspaceId, note: 'postId' });",
      "  ctx.authorize('posts:read', { workspaceId, extra: { postId } });",
      "  const u = 'https://example.com';",
      "  ctx.authorize('posts:read', { workspaceId });",
      '  const x = f(/* a */ 1);',
      "  /* why */ ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId, postId: void 0 });",
      '  default:',
      "    ctx.authorize('posts:read', { workspaceId });",
      "  const r = /'/g;",
      "  ctx.authorize('posts:read', { workspaceId });",
      '  const q = /^\\/*/;',
      "  ctx.authorize('posts:read', { workspaceId });",
      `  const t = \`a${'$'}{b ? '\`' : ''}c\`;`,
      "  ctx.authorize('posts:read', { workspaceId });",
    ];
    const lineNumbers = [
      1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 22, 24, 25, 27, 29, 31, 33,
    ];
    expect(flagged(lines)).toEqual(lineNumbers.map((line) => `${FILE}:${line}`).sort());
  });

  it('passes a used decision, a resource that cannot be scoped, and other actions', () => {
    const lines = [
      "  const decision = ctx.authorize('posts:read', { workspaceId });",
      "  if (ctx.authorize('media:read', { workspaceId }).kind === 'allow_scoped') throw e;",
      "  return ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId, postId, units });",
      "  ctx.authorize('channels:read', { workspaceId, units: [unit] });",
      "  ctx.authorize('posts:draft', { workspaceId });",
      "  ctx.authorize('instance:read', { workspaceId });",
      "  const a = { case: ctx.authorize('posts:read', { workspaceId }) };",
      "  const b = { default: ctx.authorize('posts:read', { workspaceId }) };",
      "  const c = k === 'case' ? x :",
      "    ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId, link: 'https://x', postId });",
      '  const d = {',
      "    default: ctx.authorize('posts:read', { workspaceId }),",
      '  };',
      "  const e = x.case ? y : ctx.authorize('posts:read', { workspaceId });",
      '  const f = a / b / c;',
      "  const g = ctx.authorize('posts:read', { workspaceId });",
    ];
    expect(flagged(lines)).toEqual([]);
  });

  it('skips test files', () => {
    const sources = new Map([
      ['apps/server/src/posts/a.test.ts', "ctx.authorize('posts:read', { workspaceId });"],
    ]);
    expect(discardedScopedReads(sources, SCOPES)).toEqual([]);
  });

  it('flags a second discarded read in an excepted file', () => {
    const rule = { reason: 'r', calls: ["ctx.authorize('posts:read', { workspaceId })"] };
    const lines = [
      "  ctx.authorize('posts:read', { workspaceId });",
      "  ctx.authorize('posts:read', { workspaceId });",
    ];
    expect(flagged(lines, new Map([[FILE, rule]]))).toEqual([`${FILE}:2`]);
  });
});
