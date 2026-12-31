import { Readable } from 'node:stream';
import { expect, it } from 'vitest';
import { spawnPgTools } from './pg-tools.ts';

it.each([
  ['psql:<stdin>:7: ERROR:  no such table', 'psql failed: no such table'],
  ['psql: error: connection to server failed: FATAL:  too many clients', 'psql failed: too many'],
  ['psql:<stdin>:7: error: connection to server was lost', 'psql failed: connection to server was'],
  ['DETAIL:  a row with content', 'psql failed'],
  [
    'psql:<stdin>:7: FATAL:  terminating connection\nCONTEXT:  COPY t, line 1: "ERROR: content"',
    'psql failed: terminating connection',
  ],
])('gives the reason of psql: %s', async (stderr, message) => {
  const { restore } = spawnPgTools((tool) =>
    tool === 'psql' ? ['sh', ['-c', `cat >/dev/null; echo '${stderr}' >&2; exit 2`]] : ['cat', []],
  );
  const error = await restore('postgres://localhost/x', Readable.from(['x']), '').catch(
    (caught: Error) => caught.message,
  );
  expect(error).toContain(message);
  expect(error).not.toContain('content');
});
