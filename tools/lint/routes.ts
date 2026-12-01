import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isTesting, valueImports } from './structure.ts';

const SERVER_SOURCE = /^apps\/server\/src\/.+\.ts$/;
const HTTP_SERVER = /^(?:hono(?:\/|$)|@hono\/|node:https?$|node:http2$)/;
const ROUTE_CALL =
  /\.(?:get|post|put|patch|delete|all|on|route|use|options|basePath|mount)\(\s*['"`][/*]|\.on\(\s*\[|\bnew\s+Hono\b/;

export const ROUTE_EXCEPTIONS: ReadonlyMap<string, string> = new Map([
  [
    'apps/server/src/base/http/pipeline/kernel.ts',
    'its one catch-all hands every request to pipeline(), which routes only defineRoute routes and authorizes them',
  ],
  [
    'apps/server/src/base/http/listen.ts',
    'binds the node:http listener to an app fetch and registers no route',
  ],
  [
    'apps/server/src/actors/media/server.ts',
    'the --role=media origin on its own hostname serves stored objects only on an HMAC-signed, expiring URL, with no session, grant or workspace',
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

export function routeBypasses(
  sources: ReadonlyMap<string, string>,
  exceptions: ReadonlyMap<string, string> = ROUTE_EXCEPTIONS,
): string[] {
  return [...sources]
    .flatMap(([file, source]) => {
      if (!SERVER_SOURCE.test(file) || isTesting(file) || exceptions.has(file)) return [];
      const servers = valueImports(source)
        .filter((target) => HTTP_SERVER.test(target))
        .map((target) => `${file} -> ${target}`);
      const calls = source
        .split('\n')
        .flatMap((line, index) => (ROUTE_CALL.test(line) ? [`${file}:${index + 1}`] : []));
      return [...servers, ...calls];
    })
    .sort();
}
