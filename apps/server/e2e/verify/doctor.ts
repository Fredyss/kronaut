import { request } from '@playwright/test';
import { authFile } from './state.ts';
import { advice, readStatus } from './status.ts';

const RESTART = 'run pnpm verify:cleanup, then pnpm verify:launch';

type Check = { readonly name: string; readonly ok: boolean; readonly detail: string };

async function probe(baseUrl: string, path: string, auth: string | null): Promise<Check> {
  const context = await request.newContext({
    baseURL: baseUrl,
    ...(auth === null ? {} : { storageState: auth }),
  });
  try {
    const response = await context.get(path, { failOnStatusCode: false });
    const detail = `HTTP ${response.status()}`;
    return {
      name: `GET ${path}`,
      ok: response.ok(),
      detail: response.ok() ? detail : `${detail}; ${RESTART}`,
    };
  } catch (err) {
    return { name: `GET ${path}`, ok: false, detail: `${(err as Error).message}; ${RESTART}` };
  } finally {
    await context.dispose();
  }
}

async function checks(): Promise<readonly Check[]> {
  const read = await readStatus();
  if (read.kind !== 'running') return [{ name: 'instance', ok: false, detail: advice(read) }];
  const { baseUrl, pid } = read.state;
  return [
    { name: 'process', ok: true, detail: `pid ${pid}, ${baseUrl}` },
    await probe(baseUrl, '/healthz', null),
    await probe(baseUrl, '/v1/me', authFile(pid)),
  ];
}

const results = await checks();
for (const check of results) {
  process.stdout.write(`${check.ok ? 'ok  ' : 'FAIL'} ${check.name}: ${check.detail}\n`);
}
process.exit(results.every((check) => check.ok) ? 0 : 1);
