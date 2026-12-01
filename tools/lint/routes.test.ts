import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROUTE_EXCEPTIONS, routeBypasses, serverSources } from './routes.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('server routes', () => {
  const sources = serverSources(ROOT);

  it('sees the server source', () => {
    expect(sources.size).toBeGreaterThan(300);
    expect(sources.has('apps/server/src/api-routes.ts')).toBe(true);
  });

  it('registers every route through the defineRoute pipeline', () => {
    expect(routeBypasses(sources)).toEqual([]);
  });

  it.each([...ROUTE_EXCEPTIONS])('still needs every part of the exception for %s', (file, rule) => {
    const found = routeBypasses(new Map([[file, sources.get(file) ?? '']]), new Map());
    expect(found).toHaveLength(rule.imports.length + rule.calls.length);
  });
});

describe('the route rules', () => {
  const app = (path: string) => `apps/server/src/${path}`;

  it('flags an HTTP server import and a route registered outside the pipeline', () => {
    const sources = new Map([
      [app('posts/a.ts'), "import { Hono } from 'hono';\nexport const a = new Hono();\n"],
      [app('posts/b.ts'), "import { cors } from 'hono/cors';\nexport const c = cors;\n"],
      [app('posts/c.ts'), "import { serve } from '@hono/node-server';\nexport const s = serve;\n"],
      [
        app('posts/d.ts'),
        "import { createServer } from 'node:https';\nexport const s = createServer;\n",
      ],
      [app('posts/e.ts'), "declare const app: any;\napp.get('/x', () => 1);\napp.use(`*`, f);\n"],
      [
        app('posts/f.ts'),
        "declare const api: any;\napi.route('/v2', sub);\napi.on(['GET'], '/y', f);\n",
      ],
      [app('posts/g.ts'), 'declare const api: any;\napi.all("/z", f);\n'],
    ]);
    expect(routeBypasses(sources)).toEqual([
      'apps/server/src/posts/a.ts -> hono',
      'apps/server/src/posts/a.ts:2',
      'apps/server/src/posts/b.ts -> hono/cors',
      'apps/server/src/posts/c.ts -> @hono/node-server',
      'apps/server/src/posts/d.ts -> node:https',
      'apps/server/src/posts/e.ts:2',
      'apps/server/src/posts/e.ts:3',
      'apps/server/src/posts/f.ts:2',
      'apps/server/src/posts/f.ts:3',
      'apps/server/src/posts/g.ts:2',
    ]);
  });

  it('flags a new route or server import in an excepted file', () => {
    const file = app('base/http/pipeline/kernel.ts');
    const rule = { reason: 'r', imports: ['hono'], calls: ['const app = new Hono();'] };
    const source = [
      "import { Hono } from 'hono';",
      "import { createServer } from 'node:http';",
      'const app = new Hono();',
      "app.get('/debug', f);",
      'const second = new Hono();',
    ].join('\n');
    expect(routeBypasses(new Map([[file, source]]), new Map([[file, rule]]))).toEqual([
      `${file} -> node:http`,
      `${file}:4`,
      `${file}:5`,
    ]);
  });

  it('allows type-only imports, plain lookups, tests, helpers and the named exceptions', () => {
    const sources = new Map([
      [app('posts/a.ts'), "import type { Hono } from 'hono';\nexport type H = Hono;\n"],
      [app('posts/b.ts'), "const v = headers.get('x-request-id');\nconst m = map.get(key);\n"],
      [app('posts/c.ts'), "await Promise.all([a, b]);\nimport { isIP } from 'node:net';\n"],
      [app('posts/a.test.ts'), "import { Hono } from 'hono';\nnew Hono().get('/x', f);\n"],
      [app('posts/testing.ts'), "import { Hono } from 'hono';\nexport const t = new Hono();\n"],
      [app('base/http/listen.ts'), "import { createServer } from 'node:http';\n"],
      ['apps/server/e2e/serve.ts', "import { Hono } from 'hono';\nnew Hono();\n"],
      ['packages/core/src/a.ts', "import { Hono } from 'hono';\n"],
    ]);
    expect(routeBypasses(sources)).toEqual([]);
  });
});
