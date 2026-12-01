import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isTesting, valueImports } from './structure.ts';

const SERVER_SOURCE = /^apps\/server\/src\/.+\.ts$/;
const HTTP_SERVER = /^(?:hono(?:\/|$)|@hono\/|node:https?$|node:http2$)/;
const ROUTE_CALL =
  /\.(?:get|post|put|patch|delete|all|on|route|use|options|basePath|mount)\(\s*['"`][/*]|\.on\(\s*\[|\bnew\s+Hono\b/;

export type RouteException = {
  reason: string;
  imports: readonly string[];
  calls: readonly string[];
};

export const ROUTE_EXCEPTIONS: ReadonlyMap<string, RouteException> = new Map([
  [
    'apps/server/src/base/http/pipeline/kernel.ts',
    {
      reason:
        'its one catch-all hands every request to pipeline(), which routes only defineRoute routes and authorizes them',
      imports: ['hono'],
      calls: [
        'const app = new Hono();',
        "app.all('*', (c) => handle(c.req.raw, socketAddress(c.env)));",
      ],
    },
  ],
  [
    'apps/server/src/base/http/listen.ts',
    {
      reason: 'binds the node:http listener to an app fetch and registers no route',
      imports: ['@hono/node-server', 'node:http'],
      calls: [],
    },
  ],
  [
    'apps/server/src/actors/media/server.ts',
    {
      reason:
        'the --role=media origin on its own hostname serves stored objects only on an HMAC-signed, expiring URL, with no session, grant or workspace',
      imports: ['hono'],
      calls: ['const app = new Hono();', "app.get('*', async (c) => {"],
    },
  ],
]);

export function serverSources(root: string): Map<string, string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', 'apps/server/src'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n');
  return new Map(
    listed
      .filter((file) => SERVER_SOURCE.test(file) && existsSync(join(root, file)))
      .map((file) => [file, readFileSync(join(root, file), 'utf8')]),
  );
}

function fileBypasses(file: string, source: string, allowed: RouteException | undefined): string[] {
  const imports = allowed?.imports ?? [];
  const calls = [...(allowed?.calls ?? [])];
  const servers = valueImports(source)
    .filter((target) => HTTP_SERVER.test(target) && !imports.includes(target))
    .map((target) => `${file} -> ${target}`);
  const routes = source.split('\n').flatMap((line, index) => {
    if (!ROUTE_CALL.test(line)) return [];
    const known = calls.indexOf(line.trim());
    if (known === -1) return [`${file}:${index + 1}`];
    calls.splice(known, 1);
    return [];
  });
  return [...servers, ...routes];
}

export function routeBypasses(
  sources: ReadonlyMap<string, string>,
  exceptions: ReadonlyMap<string, RouteException> = ROUTE_EXCEPTIONS,
): string[] {
  return [...sources]
    .flatMap(([file, source]) =>
      !SERVER_SOURCE.test(file) || isTesting(file)
        ? []
        : fileBypasses(file, source, exceptions.get(file)),
    )
    .sort();
}
